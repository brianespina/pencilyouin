import "server-only";

import { db } from "@/db";
import {
  blackoutDates,
  bookings,
  businesses,
  providers,
  providerServices,
  services,
  weeklyAvailability,
} from "@/db/schema";
import { and, gte, eq, lt, gt, ne, getTableColumns } from "drizzle-orm";
import { z } from "zod";
import { dayOfWeek } from "./time";
import { DateTime } from "luxon";
import { toInstant } from "./time";
import { generateSlots } from "./slots";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

const dateSchema = z.iso.date();

export async function getAvailableSlots(
  providerId: string,
  servicesId: string,
  date: string,
): Promise<Date[]> {
  const dateIsValid = dateSchema.safeParse(date).success;
  if (!dateIsValid) return [];

  const [details] = await db
    .select({
      duration: services.durationMinutes,
      timezone: businesses.timezone,
      stepInMinutes: businesses.slotStepsInMinutes,
      providerActive: providers.active,
      serviceActive: services.active,
    })
    .from(providers)
    .innerJoin(businesses, eq(providers.businessId, businesses.id))
    .innerJoin(providerServices, eq(providers.id, providerServices.providerId))
    .innerJoin(services, eq(providerServices.serviceId, services.id))
    .where(and(eq(providers.id, providerId), eq(services.id, servicesId)));

  if (!details || !details.providerActive || !details.serviceActive) return [];

  const nextDay = DateTime.fromISO(date).plus({ days: 1 }).toISODate()!;

  const dayStart = toInstant(date, 0, details.timezone);
  const dayEnd = toInstant(nextDay, 0, details.timezone);

  const [blackouts, availability, booking] = await Promise.all([
    db
      .select({
        startDate: blackoutDates.startDate,
        endDate: blackoutDates.endDate,
      })
      .from(blackoutDates)
      .where(
        and(
          eq(blackoutDates.providerId, providerId),
          gte(blackoutDates.endDate, date),
        ),
      ),

    db
      .select({
        startTime: weeklyAvailability.startTime,
        endTime: weeklyAvailability.endTime,
      })
      .from(weeklyAvailability)
      .where(
        and(
          eq(weeklyAvailability.providerId, providerId),
          eq(weeklyAvailability.dayOfWeek, dayOfWeek(date)),
        ),
      ),

    db
      .select({
        startsAt: bookings.startsAt,
        endsAt: bookings.endsAt,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.providerId, providerId),
          lt(bookings.startsAt, dayEnd),
          gt(bookings.endsAt, dayStart),
          ne(bookings.status, "canceled"),
        ),
      ),
  ]);

  return generateSlots({
    date,
    timezone: details.timezone,
    availability,
    blackouts,
    bookings: booking,
    duration: details.duration,
    stepMinutes: details.stepInMinutes,
    now: new Date(),
  });
}

export async function getServices(businessSlug: string) {
  "use cache";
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
  "use cache";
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
