import { getServices } from "@/lib/loader";
import Link from "next/link";
import { Suspense } from "react";

export default function Book() {
  return (
    <>
      <h1>Book</h1>
      <Suspense>
        <Services />
      </Suspense>
    </>
  )
}

async function Services() {
  const services = await getServices("demo");
  if (services.length === 0) { return <>No Services</> }

  return (
    <ul>
      {
        services.map(service => (
          <li key={service.id}><Link href={`/book/${service.slug}`}>{service.name}</Link></li>
        ))
      }
    </ul>
  )
}


