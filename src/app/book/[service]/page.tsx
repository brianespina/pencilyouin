import { getServiceWithProviders } from "@/lib/loaders/services";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingCalendar } from "../BookingCalendar";
import { getBusiness } from "@/lib/loaders/business";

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


  const data = await getServiceWithProviders("demo", slug)
  if (!data) notFound()
  const selectedProvider = data.providers.find(p => p.slug === providerSlug)

  const selectedDate = typeof date === "string" ? date : undefined;
  const business = await getBusiness("demo")

  return (
    <>
      <h1>{data.service.name}</h1>
      <p>{data.service.description}</p>
      <hr />
      <ul>
        {data.providers.map(p => <li key={p.id}><Link href={`?provider=${p.slug}`}>{p.name}</Link></li>)}
      </ul>
      {selectedProvider && <BookingCalendar selectedDate={selectedDate} timezone={business.timezone} blackouts={{ startDate: "", endDate: "" }} />}
    </>
  )
}



