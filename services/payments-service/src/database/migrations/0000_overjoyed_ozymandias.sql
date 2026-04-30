CREATE TYPE "public"."payment_method" AS ENUM('orange_money', 'mtn_momo');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'processing', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."pricing_family" AS ENUM('ANNOUNCEMENT_PRICING', 'PAYMENT_PROVIDER_PRICING', 'TRANSPORTER_PRICING', 'RELAY_POINT_PRICING', 'AGENCY_ROUTE_PRICING', 'PAYOUT_PROVIDER_PRICING');--> statement-breakpoint
CREATE TYPE "public"."pricing_scope_type" AS ENUM('GLOBAL', 'AGENCY');--> statement-breakpoint
CREATE TYPE "public"."pricing_version_status" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED');--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" varchar(20) NOT NULL,
	"order_id" varchar(255) NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"amount" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'XAF' NOT NULL,
	"payment_method" "payment_method" NOT NULL,
	"external_payment_id" varchar(255),
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "payments_reference_unique" UNIQUE("reference"),
	CONSTRAINT "positive_amount" CHECK ("payments"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "webhooks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" varchar(50) NOT NULL,
	"event_type" varchar(100) NOT NULL,
	"payment_reference" varchar(100) NOT NULL,
	"raw_payload" text NOT NULL,
	"signature" varchar(500),
	"is_valid" boolean DEFAULT false,
	"processed" boolean DEFAULT false,
	"processing_result" text,
	"received_at" timestamp DEFAULT now() NOT NULL,
	"processed_at" timestamp,
	CONSTRAINT "webhook_idempotency" UNIQUE("provider","signature","payment_reference")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(255) NOT NULL,
	"value" text NOT NULL,
	"description" text,
	"category" varchar(100) DEFAULT 'general' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"priority" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "settings_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "pricing_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"family" "pricing_family" NOT NULL,
	"scope_type" "pricing_scope_type" NOT NULL,
	"scope_id" uuid,
	"version" integer NOT NULL,
	"status" "pricing_version_status" DEFAULT 'DRAFT' NOT NULL,
	"rules" jsonb NOT NULL,
	"created_by" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_by" varchar(255) NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"published_at" timestamp,
	"published_by" varchar(255),
	CONSTRAINT "pricing_versions_family_scope_version_unique" UNIQUE("family","scope_type","scope_id","version")
);
--> statement-breakpoint
CREATE INDEX "idx_payments_reference" ON "payments" USING btree ("reference");--> statement-breakpoint
CREATE INDEX "idx_payments_order_id" ON "payments" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_payments_user_status" ON "payments" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "idx_payments_external_id" ON "payments" USING btree ("external_payment_id");--> statement-breakpoint
CREATE INDEX "idx_payments_created_at" ON "payments" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_webhooks_processing" ON "webhooks" USING btree ("processed","received_at");--> statement-breakpoint
CREATE INDEX "idx_webhooks_payment_ref" ON "webhooks" USING btree ("payment_reference");--> statement-breakpoint
CREATE INDEX "pricing_versions_lookup_idx" ON "pricing_versions" USING btree ("family","scope_type","scope_id","status","version");