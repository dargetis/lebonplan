CREATE TYPE "public"."step_paid_by" AS ENUM('BUYER', 'SELLER', 'FREE');--> statement-breakpoint
DROP TABLE "agency_pricings" CASCADE;--> statement-breakpoint
ALTER TABLE "calculated_routes" ADD COLUMN "selected_routes" jsonb;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD COLUMN "price_fcfa" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD COLUMN "paid_by" "step_paid_by" DEFAULT 'FREE' NOT NULL;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD COLUMN "pricing_refs" jsonb DEFAULT '[]'::jsonb NOT NULL;