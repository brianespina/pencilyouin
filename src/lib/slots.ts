import { DateTime } from "luxon";

export function generateSlots(input: {
  date: string;
  timezone: string;
  availability: { startTime: string; endTime: string }[];
  blackouts: { startDate: string; endDate: string }[];
  bookings: { startsAt: Date; endsAt: Date }[];
  duration: number;
  stepMinutes: number;
  now: Date;
}): Date[] {
  const { date, availability, stepMinutes, duration, bookings, timezone, now } =
    input;

  //blackouts all
  const isBlackedOut = input.blackouts.some(
    (b) => b.startDate <= date && date <= b.endDate,
  );
  if (isBlackedOut) return [];

  const slotsInAvail = availability
    .flatMap((a) =>
      slotsInAvailRange(a.startTime, a.endTime, stepMinutes, duration),
    )
    .sort((a, b) => a - b);

  const slotsInMinutes = removeBookedSlots(
    slotsInAvail,
    bookings.map((b) => {
      return {
        start: jsDateToMinutes(b.startsAt, timezone),
        end: jsDateToMinutes(b.endsAt, timezone),
      };
    }),
    duration,
  );

  const slotsInstants = slotsInMinutes
    .map((m) => toInstant(date, m, timezone))
    .filter((s) => s > now);

  return slotsInstants;
}

export function toInstant(date: string, minute: number, zone: string): Date {
  const [year, month, day] = date.split("-").map(Number);

  return DateTime.fromObject(
    {
      year,
      month,
      day,
      hour: Math.floor(minute / 60),
      minute: minute % 60,
    },
    { zone },
  ).toJSDate();
}

//assumes same-day times
export function jsDateToMinutes(date: Date, zone: string): number {
  const local = DateTime.fromJSDate(date, { zone });
  return local.hour * 60 + local.minute;
}

export function removeBookedSlots(
  slots: number[],
  bookings: { start: number; end: number }[],
  durationMinutes: number,
): number[] {
  const filteredSlots = slots.filter((s) => {
    const slotEnd = s + durationMinutes;
    return bookings.every((b) => b.start >= slotEnd || s >= b.end);
  });

  return filteredSlots;
}

export function slotsInAvailRange(
  startTime: string,
  endTime: string,
  stepMinutes: number,
  durationMinutes: number,
): number[] {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);

  const slots: number[] = [];

  for (
    let slotStart = start;
    slotStart + durationMinutes <= end;
    slotStart += stepMinutes
  ) {
    slots.push(slotStart);
  }

  return slots;
}

export function toMinutes(time: string): number {
  const [hour, minutes] = time.split(":").map(Number);
  return hour * 60 + minutes;
}
