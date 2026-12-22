"use client"

import { Calendar } from "@/components/ui/calendar";
import { DateTime } from "luxon";

export function BookingCalendar({ selectedDate, timezone, blackouts }: {
  selectedDate?: string;
  timezone: string;
  blackouts: { startDate: string, endDate: string }
}) {
  if (!selectedDate) {
    return (
      <Calendar mode="single"
        className="rounded-lg border" />
    )
  }
  return (
    <Calendar mode="single" selected={DateTime.fromISO(selectedDate).toJSDate()}
      className="rounded-lg border" />
  )
}
