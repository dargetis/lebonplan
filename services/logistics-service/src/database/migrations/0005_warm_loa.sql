CREATE TYPE "public"."agency_attachment_request_actor_type" AS ENUM('TRANSPORTER', 'RELAY_POINT');--> statement-breakpoint
CREATE TYPE "public"."agency_attachment_request_status" AS ENUM('pending', 'approved', 'rejected', 'cancelled');--> statement-breakpoint
CREATE TABLE "agency_attachment_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"actor_type" "agency_attachment_request_actor_type" NOT NULL,
	"actor_id" uuid NOT NULL,
	"requester_user_id" varchar(255) NOT NULL,
	"submitted_code" varchar(32) NOT NULL,
	"status" "agency_attachment_request_status" DEFAULT 'pending' NOT NULL,
	"rejection_reason" text,
	"reviewed_by_user_id" varchar(255),
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "invitation_code" varchar(32);