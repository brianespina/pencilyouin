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

  const freeSlots = removeBookedSlots(
    slotsInAvail.map((m) => toInstant(date, m, timezone).getTime()),
    bookings.map((b) => {
      return {
        start: b.startsAt.getTime(),
        end: b.endsAt.getTime(),
      };
    }),
    duration * 60_000,
  );

  const slotsInstants = freeSlots
    .map((ms) => new Date(ms))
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

export function removeBookedSlots(
  slots: number[],
  bookings: { start: number; end: number }[],
  duration: number,
): number[] {
  const filteredSlots = slots.filter((s) => {
    const slotEnd = s + duration;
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
