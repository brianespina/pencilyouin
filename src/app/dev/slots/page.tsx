import { getAvailableSlots } from "@/lib/loaders/slots";
import { DateTime } from "luxon";
import { Suspense } from "react";

export default async function DevSlotsPage() {

	return (
		<Suspense fallback={<p>Loading available times…</p>}>
			<Slots />
		</Suspense>
	)
}

async function Slots() {
	const slots = await getAvailableSlots("65be6f8b-3011-46cf-966a-3a09d18b37eb", "27464ab8-a636-44da-96e0-b035eb647a21", "2026-12-21")

	if (slots.length === 0) {
		return <p>No available times on this day.</p>;
	}

	return (
		< ul className="space-y-1 p-6 font-mono" >
			{
				slots.map((slot) => (
					<li key={slot.toISOString()}>
						{DateTime.fromJSDate(slot, { zone: "America/New_York" }).toFormat(
							"ccc, LLL d · h:mm a",
						)}
					</li>
				))
			}
		</ul >
	)
}
