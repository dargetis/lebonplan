CREATE TYPE "public"."payment_method" AS ENUM ('orange_money', 'mtn_momo');

--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM (
	'pending',
	'processing',
	'completed',
	'failed',
	'cancelled'
);

--> statement-breakpoint
CREATE TABLE
	"payments" (
		"id" uuid PRIMARY KEY DEFAULT gen_random_uuid () NOT NULL,
		"reference" varchar(16) NOT NULL,
		"order_id" varchar(255) NOT NULL,
		"user_id" varchar(255) NOT NULL,
		"amount" integer NOT NULL,
		"currency" varchar(3) DEFAULT 'XAF' NOT NULL,
		"payment_method" "payment_method" NOT NULL,
		"external_payment_id" varchar(255),
		"status" "payment_status" DEFAULT 'pending' NOT NULL,
		"description" text,
		"created_at" timestamp DEFAULT now () NOT NULL,
		"updated_at" timestamp DEFAULT now () NOT NULL,
		CONSTRAINT "payments_reference_unique" UNIQUE ("reference"),
		CONSTRAINT "positive_amount" CHECK ("payments"."amount" > 0)
	);

--> statement-breakpoint
CREATE TABLE
	"webhooks" (
		"id" uuid PRIMARY KEY DEFAULT gen_random_uuid () NOT NULL,
		"provider" varchar(50) NOT NULL,
		"event_type" varchar(100) NOT NULL,
		"payment_id" uuid,
		"raw_payload" text NOT NULL,
		"signature" varchar(500),
		"is_valid" boolean DEFAULT false,
		"processed" boolean DEFAULT false,
		"processing_error" text,
		"received_at" timestamp DEFAULT now () NOT NULL,
		"processed_at" timestamp,
		CONSTRAINT "webhook_idempotency" UNIQUE ("provider", "signature", "payment_id")
	);

--> statement-breakpoint
CREATE TABLE
	"settings" (
		"id" uuid PRIMARY KEY DEFAULT gen_random_uuid () NOT NULL,
		"key" varchar(255) NOT NULL,
		"value" text NOT NULL,
		"description" text,
		"category" varchar(100) DEFAULT 'general' NOT NULL,
		"is_active" boolean DEFAULT true NOT NULL,
		"priority" integer DEFAULT 0 NOT NULL,
		"created_at" timestamp DEFAULT now () NOT NULL,
		"updated_at" timestamp DEFAULT now () NOT NULL,
		CONSTRAINT "settings_key_unique" UNIQUE ("key")
	);

--> statement-breakpoint
ALTER TABLE "webhooks" ADD CONSTRAINT "webhooks_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments" ("id") ON DELETE no action ON UPDATE no action;

--> statement-breakpoint
CREATE INDEX "idx_payments_reference" ON "payments" USING btree ("reference");

--> statement-breakpoint
CREATE INDEX "idx_payments_order_id" ON "payments" USING btree ("order_id");

--> statement-breakpoint
CREATE INDEX "idx_payments_user_status" ON "payments" USING btree ("user_id", "status");

--> statement-breakpoint
CREATE INDEX "idx_payments_external_id" ON "payments" USING btree ("external_payment_id");

--> statement-breakpoint
CREATE INDEX "idx_payments_created_at" ON "payments" USING btree ("created_at" DESC NULLS LAST);

--> statement-breakpoint
CREATE INDEX "idx_webhooks_processing" ON "webhooks" USING btree ("processed", "received_at");