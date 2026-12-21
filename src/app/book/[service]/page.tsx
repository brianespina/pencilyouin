import { getService } from "@/lib/loader";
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
  const service = await getService("demo", slug)
  if (!service) notFound()

  return (
    <>
      <h1>{service.name}</h1>
      <p>{service.description}</p>
    </>
  )
}
