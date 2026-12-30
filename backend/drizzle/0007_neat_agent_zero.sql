CREATE TYPE "public"."phone_setup" AS ENUM('forward', 'business_number');--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "phone_setup" "phone_setup";--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "onboarding_completed_at" timestamp with time zone DEFAULT now();