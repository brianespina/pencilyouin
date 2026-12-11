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
  const { date } = input;

  //blackouts all
  const isBlackedOut = input.blackouts.some(
    (b) => b.startDate <= date && date <= b.endDate,
  );
  if (isBlackedOut) return [];

  //bookings that day

  return [new Date()];
}

export function slotsInRange(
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
