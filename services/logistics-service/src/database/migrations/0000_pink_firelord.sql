CREATE TYPE "public"."delivery_status" AS ENUM('pending', 'in_progress', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."handler_type" AS ENUM('SELLER', 'BUYER', 'TRANSPORTER', 'RELAY_POINT');--> statement-breakpoint
CREATE TYPE "public"."step_status" AS ENUM('pending', 'active', 'completed', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."relay_point_status" AS ENUM('active', 'maintenance', 'full');--> statement-breakpoint
CREATE TYPE "public"."transporter_status" AS ENUM('ENCOURSE', 'LIBRE');--> statement-breakpoint
CREATE TYPE "public"."transporter_type" AS ENUM('TAXI', 'MOTO', 'VELO', 'CARGO', 'BUS', 'CAMION');--> statement-breakpoint
CREATE TYPE "public"."package_status" AS ENUM('CREATED', 'DEPOSITED', 'IN_TRANSIT', 'DELIVERED', 'RETURNED');--> statement-breakpoint
CREATE TABLE "agencies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"phone_number" varchar(20) NOT NULL,
	"email" varchar(255) NOT NULL,
	"address" text NOT NULL,
	"city" varchar(100) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"license_number" varchar(100),
	"metadata" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agency_pricings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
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
CREATE TABLE "agency_relay_point" (
	"agency_id" uuid NOT NULL,
	"relay_point_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "agency_relay_point_agency_id_relay_point_id_pk" PRIMARY KEY("agency_id","relay_point_id"),
	CONSTRAINT "agency_relay_point_relay_point_id_unique" UNIQUE("relay_point_id")
);
--> statement-breakpoint
CREATE TABLE "agency_transporter" (
	"agency_id" uuid NOT NULL,
	"transporter_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "agency_transporter_agency_id_transporter_id_pk" PRIMARY KEY("agency_id","transporter_id"),
	CONSTRAINT "agency_transporter_transporter_id_unique" UNIQUE("transporter_id")
);
--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"status" "delivery_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"started_at" timestamp,
	"estimated_end" timestamp,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "delivery_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"delivery_id" uuid NOT NULL,
	"previous_step_id" uuid,
	"next_step_id" uuid,
	"handler_type" "handler_type" NOT NULL,
	"handler_id" varchar(255) NOT NULL,
	"recipient_type" "handler_type" NOT NULL,
	"recipient_id" varchar(255) NOT NULL,
	"is_mandatory" boolean DEFAULT false NOT NULL,
	"description" text,
	"relay_point_id" uuid,
	"custom_location" text,
	"status" "step_status" DEFAULT 'pending' NOT NULL,
	"location" text,
	"coordinates" varchar(100),
	"notes" text,
	"image_url" text,
	"signature" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"started_at" timestamp,
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "relay_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"representant_id" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"address" text NOT NULL,
	"city" varchar(100) NOT NULL,
	"latitude" numeric(10, 8) NOT NULL,
	"longitude" numeric(11, 8) NOT NULL,
	"metadata" jsonb,
	"capacity_weight_grams" integer NOT NULL,
	"capacity_height_cm" integer NOT NULL,
	"capacity_width_cm" integer NOT NULL,
	"contact_person" varchar(255),
	"contact_phone" varchar(20),
	"contact_email" varchar(255),
	"status" "relay_point_status" DEFAULT 'active' NOT NULL,
	"opening_hours" text,
	"special_instructions" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transporters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"representant_id" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" "transporter_type" NOT NULL,
	"capacity_weight" integer NOT NULL,
	"capacity_height" varchar(50) NOT NULL,
	"capacity_width" varchar(50) NOT NULL,
	"zones" text NOT NULL,
	"phone_number" varchar(20),
	"email" varchar(255),
	"license_number" varchar(100),
	"vehicle_info" text,
	"status" "transporter_status" DEFAULT 'LIBRE' NOT NULL,
	"current_location" text,
	"is_available" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(100) NOT NULL,
	"order_id" varchar(255) NOT NULL,
	"seller_id" varchar(255) NOT NULL,
	"buyer_id" varchar(255) NOT NULL,
	"initial_relay_point_id" uuid,
	"final_relay_point_id" uuid,
	"weight_grams" integer NOT NULL,
	"height_cm" integer NOT NULL,
	"width_cm" integer NOT NULL,
	"description" text,
	"qr_code_path" varchar(500),
	"status" "package_status" DEFAULT 'CREATED' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "packages_code_unique" UNIQUE("code")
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
ALTER TABLE "agency_pricings" ADD CONSTRAINT "agency_pricings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_pricings" ADD CONSTRAINT "agency_pricings_from_relay_point_id_relay_points_id_fk" FOREIGN KEY ("from_relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_pricings" ADD CONSTRAINT "agency_pricings_to_relay_point_id_relay_points_id_fk" FOREIGN KEY ("to_relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_relay_point" ADD CONSTRAINT "agency_relay_point_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_relay_point" ADD CONSTRAINT "agency_relay_point_relay_point_id_relay_points_id_fk" FOREIGN KEY ("relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_transporter" ADD CONSTRAINT "agency_transporter_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_transporter" ADD CONSTRAINT "agency_transporter_transporter_id_transporters_id_fk" FOREIGN KEY ("transporter_id") REFERENCES "public"."transporters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD CONSTRAINT "delivery_steps_delivery_id_deliveries_id_fk" FOREIGN KEY ("delivery_id") REFERENCES "public"."deliveries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD CONSTRAINT "delivery_steps_previous_step_id_delivery_steps_id_fk" FOREIGN KEY ("previous_step_id") REFERENCES "public"."delivery_steps"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD CONSTRAINT "delivery_steps_next_step_id_delivery_steps_id_fk" FOREIGN KEY ("next_step_id") REFERENCES "public"."delivery_steps"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD CONSTRAINT "delivery_steps_relay_point_id_relay_points_id_fk" FOREIGN KEY ("relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_initial_relay_point_id_relay_points_id_fk" FOREIGN KEY ("initial_relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_final_relay_point_id_relay_points_id_fk" FOREIGN KEY ("final_relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agency_pricings_route_idx" ON "agency_pricings" USING btree ("from_relay_point_id","to_relay_point_id");--> statement-breakpoint
CREATE INDEX "agency_pricings_agency_idx" ON "agency_pricings" USING btree ("agency_id");