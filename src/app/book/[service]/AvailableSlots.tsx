import { getAvailableSlots } from "@/lib/loaders/slots"
import { DateTime } from "luxon"

export async function AvailableSlots({ providerId, serviceId, date, timezone }: { providerId: string, serviceId: string, date: string, timezone: string }) {
  const slots = await getAvailableSlots(providerId, serviceId, date)
  return (
    <>
      <SlotButtons slots={slots} timezone={timezone} />
    </>
  )
}

function SlotButtons({ slots, timezone }: { slots: Date[], timezone: string }) {
  return (
    <ul>
      {slots.map(s => <li key={DateTime.fromJSDate(s).toMillis()}>{DateTime.fromJSDate(s, { zone: timezone }).toFormat("h:mm a")}</li>)}
    </ul>
  )
}
