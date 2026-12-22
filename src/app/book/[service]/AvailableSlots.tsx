"use client"
import { toClockTime, toEpoch } from "@/lib/time"
import { useRouter, useSearchParams } from "next/navigation"

export function AvailableSlots({ slots, timezone }: { slots: Date[], timezone: string }) {
  const searchParams = useSearchParams()
  const router = useRouter()

  const handleClick = (slot: Date) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("slot", slot.toISOString())
    router.push(`?${params.toString()}`, { scroll: false })
  }
  if (slots.length === 0) return <p>No slots on the date</p>

  return (
    <ul>
      {slots.map(slot => <li onClick={() => { handleClick(slot) }} key={toEpoch(slot)}>{toClockTime(slot, timezone)}</li>)}
    </ul>
  )
}


