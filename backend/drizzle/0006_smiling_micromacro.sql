ALTER TABLE "phone_call" DROP COLUMN "recording_consent";--> statement-breakpoint
ALTER TABLE "phone_call" DROP COLUMN "outcome";--> statement-breakpoint
ALTER TABLE "phone_call" DROP COLUMN "recording_sid";--> statement-breakpoint
ALTER TABLE "phone_call" DROP COLUMN "recording_duration_seconds";--> statement-breakpoint
DROP TYPE "public"."call_outcome";--> statement-breakpoint
DROP TYPE "public"."recording_consent";