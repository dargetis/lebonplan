CREATE TABLE "agency_pricings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transporter_id" uuid NOT NULL,
	"from_relay_point_id" uuid NOT NULL,
	"to_relay_point_id" uuid NOT NULL,
	"price_per_kg_fcfa" integer NOT NULL,
	"max_weight_kg" integer NOT NULL,
	"estimated_days" integer DEFAULT 1,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "relay_point_transporter" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"relay_point_id" uuid NOT NULL,
	"transporter_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "relay_point_transporter_relay_point_id_transporter_id_unique" UNIQUE("relay_point_id","transporter_id")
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
ALTER TABLE "relay_points" ALTER COLUMN "latitude" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "relay_points" ALTER COLUMN "longitude" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "relay_points" ADD COLUMN "city" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "relay_points" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
ALTER TABLE "agency_pricings" ADD CONSTRAINT "agency_pricings_transporter_id_transporters_id_fk" FOREIGN KEY ("transporter_id") REFERENCES "public"."transporters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_pricings" ADD CONSTRAINT "agency_pricings_from_relay_point_id_relay_points_id_fk" FOREIGN KEY ("from_relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_pricings" ADD CONSTRAINT "agency_pricings_to_relay_point_id_relay_points_id_fk" FOREIGN KEY ("to_relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relay_point_transporter" ADD CONSTRAINT "relay_point_transporter_relay_point_id_relay_points_id_fk" FOREIGN KEY ("relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relay_point_transporter" ADD CONSTRAINT "relay_point_transporter_transporter_id_transporters_id_fk" FOREIGN KEY ("transporter_id") REFERENCES "public"."transporters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agency_pricings_route_idx" ON "agency_pricings" USING btree ("from_relay_point_id","to_relay_point_id");--> statement-breakpoint
CREATE INDEX "agency_pricings_transporter_idx" ON "agency_pricings" USING btree ("transporter_id");