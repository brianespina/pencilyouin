import { db } from "@/db";
import { blackoutDates, providers, weeklyAvailability } from "@/db/schema";
import { and, eq, gte } from "drizzle-orm";
import { DateTime } from "luxon";
import { getBusiness } from "./business";
import { connection } from "next/server";
import { dayOfWeek } from "../time";

export async function getBlackouts(id: string) {
  const business = await getBusiness("demo");
  await connection();
  const now = DateTime.now().setZone(business.timezone).toISODate()!;

  return await db
    .select({
      startDate: blackoutDates.startDate,
      endDate: blackoutDates.endDate,
    })
    .from(blackoutDates)
    .where(
      and(eq(blackoutDates.providerId, id), gte(blackoutDates.endDate, now)),
    );
}

export async function getDaysOff(id: string) {
  const rows = await db
    .selectDistinct({ dayOfWeek: weeklyAvailability.dayOfWeek })
    .from(weeklyAvailability)
    .where(eq(weeklyAvailability.providerId, id));

  if (rows.length === 0) return [];

  const weekRange = [0, 1, 2, 3, 4, 5, 6];
  const daysAvailable = new Set(rows.map((row) => row.dayOfWeek % 7));

  const daysOff = weekRange.filter((day) => !daysAvailable.has(day));
  return daysOff;
}
