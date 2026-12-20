CREATE TYPE "public"."lead_intake_status" AS ENUM('in_progress', 'completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."lead_status" AS ENUM('new', 'contacted', 'won', 'lost');--> statement-breakpoint
CREATE TYPE "public"."message_direction" AS ENUM('inbound', 'outbound');--> statement-breakpoint
CREATE TABLE "lead" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"caller_phone" text NOT NULL,
	"call_sid" text,
	"intake_status" "lead_intake_status" DEFAULT 'in_progress' NOT NULL,
	"status" "lead_status" DEFAULT 'new' NOT NULL,
	"urgent" boolean DEFAULT false NOT NULL,
	"safety_flag" boolean DEFAULT false NOT NULL,
	"caller_name" text,
	"address" text,
	"job_description" text,
	"callback_time" text,
	"ai_turns" smallint DEFAULT 0 NOT NULL,
	"voicemail_recording_sid" text,
	"voicemail_duration_seconds" smallint,
	"last_message_at" timestamp with time zone DEFAULT now() NOT NULL,
	"summary_sent_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lead_call_sid_unique" UNIQUE("call_sid")
);
--> statement-breakpoint
CREATE TABLE "lead_message" (
	"id" text PRIMARY KEY NOT NULL,
	"lead_id" text NOT NULL,
	"direction" "message_direction" NOT NULL,
	"body" text NOT NULL,
	"twilio_sid" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lead_message_twilio_sid_unique" UNIQUE("twilio_sid")
);
--> statement-breakpoint
CREATE TABLE "phone_number" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"e164" text NOT NULL,
	"twilio_sid" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phone_number_organization_id_unique" UNIQUE("organization_id"),
	CONSTRAINT "phone_number_e164_unique" UNIQUE("e164"),
	CONSTRAINT "phone_number_twilio_sid_unique" UNIQUE("twilio_sid")
);
--> statement-breakpoint
CREATE TABLE "phone_verification" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"phone" text NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" smallint DEFAULT 0 NOT NULL,
	"sent_at" timestamp with time zone[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sms_opt_out" (
	"organization_id" text NOT NULL,
	"phone" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sms_opt_out_organization_id_phone_pk" PRIMARY KEY("organization_id","phone")
);
--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "alert_phone" text;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "alert_phone_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "voicemail_greeting" text;--> statement-breakpoint
ALTER TABLE "lead" ADD CONSTRAINT "lead_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lead_message" ADD CONSTRAINT "lead_message_lead_id_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."lead"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phone_number" ADD CONSTRAINT "phone_number_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phone_verification" ADD CONSTRAINT "phone_verification_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sms_opt_out" ADD CONSTRAINT "sms_opt_out_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lead_organization_created_idx" ON "lead" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "lead_organization_caller_idx" ON "lead" USING btree ("organization_id","caller_phone","created_at");--> statement-breakpoint
CREATE INDEX "lead_intake_last_message_idx" ON "lead" USING btree ("intake_status","last_message_at");--> statement-breakpoint
CREATE INDEX "lead_message_lead_idx" ON "lead_message" USING btree ("lead_id","created_at");