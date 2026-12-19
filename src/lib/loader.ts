/*
 * data we need here
  date: string; -> Date the bookings is done.
  timezone: string; -> business timezone -> should be just a simple db query
  availability: { startTime: string; endTime: string }[]; - provider availability 
  blackouts: { startDate: string; endDate: string }[]; - provider blackouts
  bookings: { startsAt: Date; endsAt: Date }[]; - provider bookings
  duration: number; - service duration
  stepMinutes: number; -> should be in the business
  now: Date; -> date now 
*/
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
import { and, gte, eq, lt, gt, ne } from "drizzle-orm";
import { z } from "zod";
import { dayOfWeek } from "./time";
import { DateTime } from "luxon";
import { toInstant } from "./time";

const dateSchema = z.iso.date();

export async function getAvailableSlots(
  providerId: string,
  servicesId: string,
  date: string,
): Promise<Date[]> {
  const dateIsValid = dateSchema.safeParse(date).success;
  if (!dateIsValid) return [];

  const [provider] = await db
    .select({
      duration: services.durationMinutes,
      timezone: businesses.timezone,
      stepInMinutes: businesses.slotStepsInMinutes,
    })
    .from(providers)
    .innerJoin(businesses, eq(providers.businessId, businesses.id))
    .innerJoin(providerServices, eq(providers.id, providerServices.providerId))
    .innerJoin(services, eq(providerServices.serviceId, services.id))
    .where(and(eq(providers.id, providerId), eq(services.id, servicesId)));

  const nextDay = DateTime.fromISO(date).plus({ days: 1 }).toISODate()!;

  const dayStart = toInstant(date, 0, provider.timezone);
  const dayEnd = toInstant(nextDay, 0, provider.timezone);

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
      .select()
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

  return [];
}
