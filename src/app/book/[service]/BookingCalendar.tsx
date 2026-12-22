"use client"

import { Calendar } from "@/components/ui/calendar";
import { DateTime } from "luxon";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";


export function BookingCalendar({ selectedDate, timezone, blackouts, daysOff }: {
  selectedDate?: string;
  timezone: string;
  blackouts: { startDate: string, endDate: string }[]
  daysOff: number[]
}) {
  const today = DateTime.now().setZone(timezone).startOf("day").toJSDate();
  const toDate = (iso: string) => DateTime.fromISO(iso, { zone: timezone }).toJSDate();

  const disabledDays = [
    { before: today },
    { dayOfWeek: daysOff },
    ...blackouts.map((b) => ({ from: toDate(b.startDate), to: toDate(b.endDate) })),   // blackout ranges
  ];

  const searchParams = useSearchParams()
  const router = useRouter()

  const handleSelect = (date: Date | undefined) => {
    const params = new URLSearchParams(searchParams.toString())

    if (date === undefined) {
      params.delete("date")
    } else {
      const dateIso = DateTime.fromJSDate(date, { zone: timezone }).toISODate()!
      params.set("date", dateIso)
    }
    params.delete("slot")
    router.push(`?${params.toString()}`, { scroll: false })
  }


  return (
    <Calendar mode="single"
      today={today}
      selected={selectedDate ? toDate(selectedDate) : undefined}
      disabled={disabledDays}
      onSelect={d => { handleSelect(d) }}
      timeZone={timezone}
      className="rounded-lg border" />
  )
}

