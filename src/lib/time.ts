import { DateTime } from "luxon";

export function dayOfWeek(date: string): number {
  return DateTime.fromISO(date).weekday;
}
