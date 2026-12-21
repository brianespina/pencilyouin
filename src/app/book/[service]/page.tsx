import { getServiceWithProviders } from "@/lib/loaders/services";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export default function Service({ params }: { params: Promise<{ service: string }> }) {
  return (
    <Suspense>
      <ServiceDetails params={params} />
    </Suspense>
  )
}

async function ServiceDetails({ params }: { params: Promise<{ service: string }> }) {
  const { service: slug } = await params;
  const data = await getServiceWithProviders("demo", slug)
  if (!data) notFound()

  return (
    <>
      <h1>{data.service.name}</h1>
      <p>{data.service.description}</p>
      <hr />
      {data.providers.map(p => <><p>{p.name}</p></>)}
    </>
  )
}
