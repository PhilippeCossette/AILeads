CREATE TYPE "public"."call_outcome" AS ENUM('ringing', 'answered', 'missed');--> statement-breakpoint
CREATE TYPE "public"."recording_consent" AS ENUM('accepted', 'declined');--> statement-breakpoint
CREATE TABLE "phone_call" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"lead_id" text,
	"call_sid" text NOT NULL,
	"caller_phone" text,
	"recording_consent" "recording_consent",
	"outcome" "call_outcome",
	"recording_sid" text,
	"recording_duration_seconds" integer,
	"transcript" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phone_call_call_sid_unique" UNIQUE("call_sid")
);
--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "voicemail_transcript" text;--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "first_sms_due_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "greeting_recording_sid" text;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "greeting_audio_id" uuid;--> statement-breakpoint
ALTER TABLE "phone_call" ADD CONSTRAINT "phone_call_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phone_call" ADD CONSTRAINT "phone_call_lead_id_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."lead"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "phone_call_organization_caller_idx" ON "phone_call" USING btree ("organization_id","caller_phone","created_at");--> statement-breakpoint
CREATE INDEX "phone_call_lead_idx" ON "phone_call" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "lead_first_sms_due_idx" ON "lead" USING btree ("first_sms_due_at");--> statement-breakpoint
ALTER TABLE "organization" ADD CONSTRAINT "organization_greeting_audio_id_unique" UNIQUE("greeting_audio_id");