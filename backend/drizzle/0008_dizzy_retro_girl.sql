CREATE TYPE "public"."lead_fit_issue" AS ENUM('outside_area', 'service_not_offered');--> statement-breakpoint
CREATE TYPE "public"."lead_urgency" AS ENUM('emergency', 'today', 'this_week', 'flexible');--> statement-breakpoint
CREATE TYPE "public"."price_unit" AS ENUM('job', 'hour', 'visit');--> statement-breakpoint
CREATE TABLE "business_faq" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"sort_order" smallint NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_service" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"sort_order" smallint NOT NULL,
	"name" text NOT NULL,
	"offered" boolean DEFAULT true NOT NULL,
	"price_min" integer,
	"price_max" integer,
	"price_unit" "price_unit",
	"note" text,
	CONSTRAINT "business_service_price_check" CHECK (("business_service"."price_min" IS NULL) = ("business_service"."price_max" IS NULL) AND "business_service"."price_min" <= "business_service"."price_max")
);
--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "urgency" "lead_urgency";--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "service_id" text;--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "fit_issue" "lead_fit_issue";--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "callback_from" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "callback_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "website" text;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "trade" text;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "service_cities" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "accepts_emergencies" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "business_faq" ADD CONSTRAINT "business_faq_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_service" ADD CONSTRAINT "business_service_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "business_faq_organization_idx" ON "business_faq" USING btree ("organization_id","sort_order");--> statement-breakpoint
CREATE INDEX "business_service_organization_idx" ON "business_service" USING btree ("organization_id","sort_order");--> statement-breakpoint
ALTER TABLE "lead" ADD CONSTRAINT "lead_service_id_business_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."business_service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lead_service_idx" ON "lead" USING btree ("service_id");