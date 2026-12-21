import { getServices } from "@/lib/loaders/services";
import Link from "next/link";
import { connection } from "next/server";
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
  await connection()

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


