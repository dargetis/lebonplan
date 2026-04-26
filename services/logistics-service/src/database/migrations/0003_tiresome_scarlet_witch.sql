CREATE TYPE "public"."actor_kyc_status" AS ENUM('pending', 'approved', 'rejected', 'exempt');--> statement-breakpoint
CREATE TYPE "public"."kyc_actor_type" AS ENUM('TRANSPORTER', 'RELAY_POINT', 'AGENCY');--> statement-breakpoint
CREATE TYPE "public"."kyc_document_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."kyc_document_type" AS ENUM('IDENTITY', 'SELFIE', 'DRIVING_LICENSE', 'VEHICLE_PHOTO', 'SHOP_FRONT_PHOTO', 'SHOP_INTERIOR_PHOTO', 'SIGNED_CONTRACT');--> statement-breakpoint
CREATE TABLE "kyc_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_type" "kyc_actor_type" NOT NULL,
	"actor_id" uuid NOT NULL,
	"document_type" "kyc_document_type" NOT NULL,
	"storage_ref" text NOT NULL,
	"original_filename" varchar(255) NOT NULL,
	"mime_type" varchar(255) NOT NULL,
	"status" "kyc_document_status" DEFAULT 'pending' NOT NULL,
	"rejection_reason" text,
	"reviewed_by" varchar(255),
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "kyc_status" "actor_kyc_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "relay_points" ADD COLUMN "kyc_status" "actor_kyc_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "transporters" ADD COLUMN "kyc_status" "actor_kyc_status" DEFAULT 'pending' NOT NULL;