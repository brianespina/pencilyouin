import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  uniqueIndex,
  primaryKey,
  date,
  smallint,
  time,
  index,
  check,
} from "drizzle-orm/pg-core";
export * from "./auth-schema";
import { user } from "./auth-schema";
import { sql } from "drizzle-orm";
import { unique } from "drizzle-orm/gel-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const businesses = pgTable(
  "businesses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    timezone: text("timezone").notNull(),
    currency: text("currency").notNull(),
    cancelationNoticeHours: integer("cancelation_notice_hours")
      .default(24)
      .notNull(),
    ...timestamps,
    slotStepsInMinutes: integer("slot_steps_in_minutes").notNull().default(30),
  },
  (t) => [
    check(
      "business_slot_step_valid",
      sql`${t.slotStepsInMinutes} in (10, 15, 20,  25, 30, 35, 40, 45, 50, 55, 60)`,
    ),
  ],
);

export const providers = pgTable(
  "providers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    title: text("title").notNull(),
    bio: text("bio"),
    userId: text("user_id")
      .unique()
      .references(() => user.id),
    slug: text("slug").notNull(),
    active: boolean("active").notNull().default(true),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("providers_business_slug_unique").on(t.businessId, t.slug),
  ],
);

export const services = pgTable(
  "services",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    priceCents: integer("price_cents").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("services_business_slug_unique").on(t.businessId, t.slug),
    check("services_slug_format", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check("duration_minutes_greaterthan_zero", sql`${t.durationMinutes} > 0`),
    check("price_cent_no_negative", sql`${t.priceCents} >= 0`),
  ],
);

export const providerServices = pgTable(
  "provider_services",
  {
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [primaryKey({ columns: [t.providerId, t.serviceId] })],
);

export const blackoutDates = pgTable(
  "blackout_dates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    reason: text("reason"),
    ...timestamps,
  },
  (t) => [
    check(
      "blackout_dates_end_on_or_after_start",
      sql`${t.endDate} >= ${t.startDate}`,
    ),
  ],
);

export const weeklyAvailability = pgTable(
  "weekly_availability",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id, { onDelete: "cascade" }),
    dayOfWeek: smallint("day_of_week").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    ...timestamps,
  },
  (t) => [
    check(
      "weekly_availability_end_after_start",
      sql`${t.endTime} > ${t.startTime}`,
    ),
    check(
      "weekly_availability_day_of_week_range",
      sql`${t.dayOfWeek} between 1 and 7`,
    ),
  ],
);

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("customer_business_email_unique").on(t.businessId, t.email),
  ],
);

export const bookingStatuses = [
  "pending",
  "confirmed",
  "checked_in",
  "checked_out",
  "no_show",
  "canceled",
] as const;
export type BookingStatus = (typeof bookingStatuses)[number];

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => providers.id),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: text("status", { enum: bookingStatuses })
      .notNull()
      .default("pending"),
    priceCents: integer("price_cents").notNull(),
    manageTokenHash: text("manage_token_hash").notNull().unique(),
    canceledAt: timestamp("canceled_at", { withTimezone: true }),
    customerNotes: text("customer_notes"),
    ...timestamps,
  },
  (t) => [
    index("bookings_provider_starts_idx").on(t.providerId, t.startsAt),
    index("bookings_business_starts_idx").on(t.businessId, t.startsAt),
    check("bookings_ends_after_starts", sql`${t.endsAt} > ${t.startsAt}`),
    check(
      "bookings_status_valid",
      sql`${t.status} in ('pending', 'confirmed', 'checked_in', 'checked_out', 'no_show', 'canceled')`,
    ),
  ],
);
