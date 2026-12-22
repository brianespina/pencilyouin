import { DateTime } from "luxon";
import z from "zod";
import { getBusiness } from "./loaders/business";

export const calendarDateSchema = z.iso.date();

export function dayOfWeek(date: string): number {
  return DateTime.fromISO(date).weekday;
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

export function toMinutes(time: string): number {
  const [hour, minutes] = time.split(":").map(Number);
  return hour * 60 + minutes;
}

export async function toClockTime(time: Date, timezone: string) {
  return DateTime.fromJSDate(time, { zone: timezone }).toFormat("h:mm a");
}

export function toEpoch(date: Date) {
  return DateTime.fromJSDate(date).toMillis();
}
