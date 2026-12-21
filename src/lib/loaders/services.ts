"use cache";
import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { businesses, providers, providerServices, services } from "@/db/schema";
import { eq, and, getTableColumns } from "drizzle-orm";
import { db } from "@/db";

export async function getServices(businessSlug: string) {
  cacheTag("services");
  cacheLife("hours");
  return await db
    .select({
      id: services.id,
      name: services.name,
      slug: services.slug,
    })
    .from(services)
    .innerJoin(businesses, eq(services.businessId, businesses.id))
    .where(and(eq(businesses.slug, businessSlug), eq(services.active, true)));
}

export async function getService(businessSlug: string, serviceSlug: string) {
  cacheTag("services");
  cacheLife("hours");

  const [service] = await db
    .select(getTableColumns(services))
    .from(services)
    .innerJoin(businesses, eq(services.businessId, businesses.id))
    .where(
      and(
        eq(businesses.slug, businessSlug),
        eq(services.active, true),
        eq(services.slug, serviceSlug),
      ),
    );

  return service;
}

export async function getServiceWithProviders(
  businessSlug: string,
  serviceSlug: string,
) {
  cacheTag("services", "providers");
  cacheLife("hours");

  const rows = await db
    .select({
      service: getTableColumns(services),
      providers: getTableColumns(providers),
    })
    .from(services)
    .innerJoin(providerServices, eq(services.id, providerServices.serviceId))
    .innerJoin(providers, eq(providers.id, providerServices.providerId))
    .innerJoin(businesses, eq(businesses.id, services.businessId))
    .where(
      and(
        eq(businesses.slug, businessSlug),
        eq(services.slug, serviceSlug),
        eq(providers.active, true),
      ),
    );

  if (rows.length === 0) return undefined;

  return {
    service: rows[0].service,
    providers: rows.map((row) => row.providers),
  };
}
