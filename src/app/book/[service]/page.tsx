import { getServiceWithProviders } from "@/lib/loaders/services";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingCalendar } from "./BookingCalendar";
import { getBusiness } from "@/lib/loaders/business";
import { getBlackouts, getDaysOff } from "@/lib/loaders/providers";
import { AvailableSlots } from "./AvailableSlots";
import { getAvailableSlots } from "@/lib/loaders/slots";

export default function Service({ params, searchParams }: PageProps<"/book/[service]">) {
  return (
    <Suspense>
      <ServiceDetails params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function ServiceDetails({ params, searchParams }: PageProps<"/book/[service]">) {
  const { service: slug } = await params;
  const { provider, date } = await searchParams;
  const providerSlug = typeof provider === "string" ? provider : undefined;


  const [data, { timezone }] = await Promise.all([
    getServiceWithProviders("demo", slug),
    getBusiness("demo")
  ])
  if (!data) notFound()

  const selectedProvider = data.providers.find(p => p.slug === providerSlug)
  const blackouts = selectedProvider ? await getBlackouts(selectedProvider?.id) : []
  const selectedDate = typeof date === "string" ? date : undefined;

  const slots = selectedProvider && selectedDate ? await getAvailableSlots(selectedProvider.id, data.service.id, selectedDate) : undefined
  const daysOff = selectedProvider ? await getDaysOff(selectedProvider.id) : []

  return (
    <>
      <h1>{data.service.name}</h1>
      <p>{data.service.description}</p>
      <hr />
      <ul>
        {data.providers.map(p => <li key={p.id}><Link href={`?provider=${p.slug}`}>{p.name}</Link></li>)}
      </ul>
      {selectedProvider && <BookingCalendar daysOff={daysOff} selectedDate={selectedDate} timezone={timezone} blackouts={blackouts} />}
      {slots && <AvailableSlots slots={slots} timezone={timezone} />}
    </>
  )
}




