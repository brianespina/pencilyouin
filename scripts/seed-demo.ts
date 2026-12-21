import { config } from "dotenv";
config({ path: ".env.local" });

import { createHash, randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import type { BookingStatus } from "../src/db/schema";

const {
  businesses,
  providers,
  services,
  providerServices,
  weeklyAvailability,
  blackoutDates,
  customers,
  bookings,
} = schema;

const DEMO_SLUG = "demo";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

// Dates are relative to NEXT week, so the demo always shows upcoming bookings.
// dayOffset: 0 = next Monday, 1 = next Tuesday, ... 7 = the Monday after.
//
// Postgres does the timezone work: it builds the wall-clock time in the
// business timezone, then converts it to an exact timestamptz. Convert at
// the edges, never in the middle.
function at(timezone: string, dayOffset: number, time: string) {
  return sql`(date_trunc('week', now() at time zone ${timezone}) + make_interval(days => ${7 + dayOffset}) + ${time}::interval) at time zone ${timezone}`;
}

function onDate(timezone: string, dayOffset: number) {
  return sql`(date_trunc('week', now() at time zone ${timezone}) + make_interval(days => ${7 + dayOffset}))::date`;
}

// The raw token would go in the customer's email link. Only its hash is stored.
// For demo data nobody receives the email, so the raw token is thrown away.
function newManageTokenHash() {
  const token = randomBytes(32).toString("base64url");
  return createHash("sha256").update(token).digest("hex");
}

// Day numbers for weekly_availability: 0 = Sunday ... 6 = Saturday.
function shifts(
  providerId: string,
  days: number[],
  ranges: [string, string][],
) {
  return days.flatMap((dayOfWeek) =>
    ranges.map(([startTime, endTime]) => ({
      providerId,
      dayOfWeek,
      startTime,
      endTime,
    })),
  );
}

async function main() {
  const pool = new Pool({ connectionString: requireEnv("DATABASE_URL") });
  const db = drizzle(pool, { schema });

  try {
    await db.transaction(async (tx) => {
      const [business] = await tx
        .select({ id: businesses.id, timezone: businesses.timezone })
        .from(businesses)
        .where(eq(businesses.slug, DEMO_SLUG));

      if (!business) {
        throw new Error('No demo business found. Run "npm run db:seed" first.');
      }

      const [existingProvider] = await tx
        .select({ id: providers.id })
        .from(providers)
        .where(eq(providers.businessId, business.id))
        .limit(1);

      if (existingProvider) {
        console.log("Demo data already exists, nothing to do.");
        return;
      }

      const tz = business.timezone;

      // --- Providers ---------------------------------------------------------
      // None of them have a login (userId is empty). Linking a provider to a
      // staff account happens later, from the admin dashboard.
      const providerRows = await tx
        .insert(providers)
        .values([
          {
            businessId: business.id,
            name: "Dr. Maya Santos",
            title: "DDS",
            slug: "dr-santos",
            bio: "General dentistry, fillings, and cosmetic work.",
          },
          {
            businessId: business.id,
            name: "Dr. James Reyes",
            title: "DMD",
            slug: "dr-reyes",
            bio: "Evening and Saturday appointments.",
          },
          {
            businessId: business.id,
            name: "Lena Cruz",
            title: "Dental Hygienist",
            slug: "lena-cruz",
            bio: "Cleanings and whitening.",
          },
        ])
        .returning({ id: providers.id, slug: providers.slug });

      const providerId = Object.fromEntries(
        providerRows.map((p) => [p.slug, p.id]),
      );

      // --- Services ----------------------------------------------------------
      const serviceRows = await tx
        .insert(services)
        .values([
          {
            businessId: business.id,
            name: "Consultation",
            description: "Check-up and treatment plan.",
            priceCents: 6000,
            durationMinutes: 30,
            slug: "consultation",
          },
          {
            businessId: business.id,
            name: "Cleaning",
            description: "Scaling and polishing.",
            priceCents: 12000,
            durationMinutes: 45,
            slug: "cleaning",
          },
          {
            businessId: business.id,
            name: "Filling",
            description: "Composite filling for one tooth.",
            priceCents: 18000,
            durationMinutes: 60,
            slug: "filling",
          },
          {
            businessId: business.id,
            name: "Whitening",
            description: "In-office whitening session.",
            priceCents: 25000,
            durationMinutes: 60,
            slug: "whitening",
          },
        ])
        .returning({
          id: services.id,
          name: services.name,
          priceCents: services.priceCents,
          durationMinutes: services.durationMinutes,
        });

      const serviceByName = Object.fromEntries(
        serviceRows.map((s) => [s.name, s]),
      );

      // --- Who offers what (not everyone offers everything) ------------------
      await tx.insert(providerServices).values([
        {
          providerId: providerId["dr-santos"],
          serviceId: serviceByName["Consultation"].id,
        },
        {
          providerId: providerId["dr-santos"],
          serviceId: serviceByName["Filling"].id,
        },
        {
          providerId: providerId["dr-santos"],
          serviceId: serviceByName["Whitening"].id,
        },
        {
          providerId: providerId["dr-reyes"],
          serviceId: serviceByName["Consultation"].id,
        },
        {
          providerId: providerId["dr-reyes"],
          serviceId: serviceByName["Filling"].id,
        },
        {
          providerId: providerId["lena-cruz"],
          serviceId: serviceByName["Cleaning"].id,
        },
        {
          providerId: providerId["lena-cruz"],
          serviceId: serviceByName["Whitening"].id,
        },
      ]);

      // --- Weekly availability (lunch break = the gap between two rows) ------
      await tx.insert(weeklyAvailability).values([
        // Santos: Monday to Thursday, lunch 12 to 1, Fridays off
        ...shifts(
          providerId["dr-santos"],
          [1, 2, 3, 4],
          [
            ["09:00", "12:00"],
            ["13:00", "17:00"],
          ],
        ),
        // Reyes: Tuesday to Saturday, later hours
        ...shifts(
          providerId["dr-reyes"],
          [2, 3, 4, 5, 6],
          [
            ["10:00", "14:00"],
            ["15:00", "19:00"],
          ],
        ),
        // Cruz: Monday, Wednesday, Friday, early hours
        ...shifts(
          providerId["lena-cruz"],
          [1, 3, 5],
          [
            ["08:00", "12:00"],
            ["13:00", "16:00"],
          ],
        ),
      ]);

      // --- Blackout: Santos away Monday to Wednesday of the week after next ---
      await tx.insert(blackoutDates).values({
        providerId: providerId["dr-santos"],
        startDate: onDate(tz, 7),
        endDate: onDate(tz, 9),
        reason: "Dental conference",
      });

      // --- Customers -----------------------------------------------------------
      const customerRows = await tx
        .insert(customers)
        .values([
          {
            businessId: business.id,
            name: "Ana Lopez",
            email: "ana.lopez@example.com",
            phone: "+1 212 555 0101",
          },
          {
            businessId: business.id,
            name: "Ben Carter",
            email: "ben.carter@example.com",
            phone: "+1 212 555 0102",
          },
          {
            businessId: business.id,
            name: "Chloe Nguyen",
            email: "chloe.nguyen@example.com",
          },
        ])
        .returning({ id: customers.id, email: customers.email });

      const customerId = Object.fromEntries(
        customerRows.map((c) => [c.email, c.id]),
      );

      // --- Bookings (all next week) -------------------------------------------
      // Each one is chosen to exercise a rule:
      const plan: {
        customer: string;
        provider: string;
        service: string;
        day: number;
        start: string;
        status: BookingStatus;
        note?: string;
      }[] = [
        // Monday with Dr. Santos: three back-to-back appointments.
        // [9:00, 9:30) then [9:30, 10:00) then [10:00, 11:00): no overlap.
        {
          customer: "ana.lopez@example.com",
          provider: "dr-santos",
          service: "Consultation",
          day: 0,
          start: "09:00",
          status: "confirmed",
        },
        {
          customer: "chloe.nguyen@example.com",
          provider: "dr-santos",
          service: "Consultation",
          day: 0,
          start: "09:30",
          status: "confirmed",
        },
        {
          customer: "ben.carter@example.com",
          provider: "dr-santos",
          service: "Filling",
          day: 0,
          start: "10:00",
          status: "confirmed",
        },
        // Overlaps Ana's 9:00 exactly, but it's canceled, so the constraint allows it.
        {
          customer: "ben.carter@example.com",
          provider: "dr-santos",
          service: "Consultation",
          day: 0,
          start: "09:00",
          status: "canceled",
        },
        // Ana is a returning customer: a second booking with a different provider.
        {
          customer: "ana.lopez@example.com",
          provider: "lena-cruz",
          service: "Cleaning",
          day: 2,
          start: "08:00",
          status: "pending",
          note: "Sensitive teeth on the left side.",
        },
        // Same 10:00 slot as Santos on another day, different provider: always fine.
        {
          customer: "ben.carter@example.com",
          provider: "dr-reyes",
          service: "Consultation",
          day: 1,
          start: "10:00",
          status: "confirmed",
        },
      ];

      await tx.insert(bookings).values(
        plan.map((b) => {
          const service = serviceByName[b.service];
          return {
            businessId: business.id,
            providerId: providerId[b.provider],
            serviceId: service.id,
            customerId: customerId[b.customer],
            startsAt: at(tz, b.day, b.start),
            endsAt: sql`${at(tz, b.day, b.start)} + make_interval(mins => ${service.durationMinutes})`,
            status: b.status,
            // Snapshot of the price at booking time.
            priceCents: service.priceCents,
            manageTokenHash: newManageTokenHash(),
            canceledAt: b.status === "canceled" ? new Date() : null,
            customerNotes: b.note ?? null,
          };
        }),
      );

      console.log(
        `Seeded ${providerRows.length} providers, ${serviceRows.length} services, ` +
          `${customerRows.length} customers, and ${plan.length} bookings for "${DEMO_SLUG}".`,
      );
    });
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
