ALTER TABLE "services" ADD COLUMN "slug" text;--> statement-breakpoint
UPDATE "services" SET "slug" = lower(replace("name", ' ', '-'));--> statement-breakpoint
ALTER TABLE "services" ALTER COLUMN "slug" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "services_business_slug_unique" ON "services" USING btree ("business_id","slug");--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "services_slug_format" CHECK ("services"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "duration_minutes_greaterthan_zero" CHECK ("services"."duration_minutes" > 0);--> statement-breakpoint
ALTER TABLE "services" ADD CONSTRAINT "price_cent_no_negative" CHECK ("services"."price_cents" >= 0);
