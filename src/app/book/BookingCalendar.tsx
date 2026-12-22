"use client"

import { Calendar } from "@/components/ui/calendar";
import { DateTime } from "luxon";


export function BookingCalendar({ selectedDate, timezone, blackouts }: {
  selectedDate?: string;
  timezone: string;
  blackouts: { startDate: string, endDate: string }[]
}) {
  const today = DateTime.now().setZone(timezone).startOf("day").toJSDate();
  const toDate = (iso: string) => DateTime.fromISO(iso, { zone: timezone }).toJSDate();

  const disabledDays = [
    { before: today },
    { dayOfWeek: [0, 6] },
    ...blackouts.map((b) => ({ from: toDate(b.startDate), to: toDate(b.endDate) })),   // blackout ranges
  ];

  return (
    <Calendar mode="single"
      today={today}
      selected={selectedDate ? toDate(selectedDate) : undefined}
      disabled={disabledDays}
      className="rounded-lg border" />
  )
}
