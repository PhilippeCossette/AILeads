CREATE TYPE "public"."lead_flag" AS ENUM('off_topic', 'abusive');--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "flags" "lead_flag"[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "lead" ADD COLUMN "open_questions" text[] DEFAULT '{}' NOT NULL;