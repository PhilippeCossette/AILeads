CREATE TYPE "public"."lead_source" AS ENUM('phone', 'manual');--> statement-breakpoint
CREATE TABLE "owner_draft" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"lead_id" text,
	"last_twilio_sid" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "source" "lead_source" DEFAULT 'phone' NOT NULL;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "daily_reminder" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "reminder_sent_on" date;--> statement-breakpoint
ALTER TABLE "owner_draft" ADD CONSTRAINT "owner_draft_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "owner_draft" ADD CONSTRAINT "owner_draft_lead_id_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."lead"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "owner_draft_lead_idx" ON "owner_draft" USING btree ("lead_id");