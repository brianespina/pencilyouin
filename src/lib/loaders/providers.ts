import { db } from "@/db";
import { blackoutDates } from "@/db/schema";
import { and, eq, gte } from "drizzle-orm";
import { DateTime } from "luxon";
import { getBusiness } from "./business";
import { connection } from "next/server";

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
