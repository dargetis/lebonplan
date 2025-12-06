CREATE TYPE "public"."address_source" AS ENUM('google_place', 'gps');--> statement-breakpoint
CREATE TABLE "addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"label" varchar(255) NOT NULL,
	"formatted_address" text NOT NULL,
	"display_address" text NOT NULL,
	"is_custom_display_address" boolean DEFAULT false NOT NULL,
	"latitude" numeric(10, 8) NOT NULL,
	"longitude" numeric(11, 8) NOT NULL,
	"city" varchar(100) NOT NULL,
	"country" varchar(100) NOT NULL,
	"district" varchar(100),
	"google_place_id" varchar(255) NOT NULL,
	"address_components" jsonb NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"accuracy" integer,
	"source" "address_source" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calculated_routes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"announce_ids" jsonb NOT NULL,
	"buyer_address_id" varchar(255) NOT NULL,
	"buyer_selected_relay_point_id" uuid NOT NULL,
	"routes" jsonb NOT NULL,
	"order_id" varchar(255),
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "addresses_user_id_idx" ON "addresses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "addresses_city_idx" ON "addresses" USING btree ("city");--> statement-breakpoint
CREATE INDEX "addresses_user_id_is_default_idx" ON "addresses" USING btree ("user_id","is_default");--> statement-breakpoint
CREATE INDEX "calculated_routes_id_idx" ON "calculated_routes" USING btree ("id");--> statement-breakpoint
CREATE INDEX "calculated_routes_session_id_idx" ON "calculated_routes" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "calculated_routes_order_id_idx" ON "calculated_routes" USING btree ("order_id");