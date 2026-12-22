"use client"
import { toClockTime, toEpoch } from "@/lib/time"
import { Button } from "@/components/ui/button"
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
    <ul className="flex gap-2 mt-2">
      {slots.map(slot => <li key={toEpoch(slot)}><Button onClick={() => { handleClick(slot) }} >{toClockTime(slot, timezone)}</Button></li>)}
    </ul>
  )
}


