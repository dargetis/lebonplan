CREATE TYPE "public"."delivery_status" AS ENUM('created', 'assigned', 'picked_up', 'in_transit', 'at_relay_point', 'out_for_delivery', 'delivered', 'failed', 'returned', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."step_type" AS ENUM('created', 'picked_up', 'arrived_at_relay', 'departed_from_relay', 'in_transit', 'out_for_delivery', 'delivery_attempted', 'delivered', 'failed', 'returned', 'exception');--> statement-breakpoint
CREATE TYPE "public"."shipment_status" AS ENUM('pending', 'picked_up', 'in_transit', 'delivered', 'failed', 'returned');--> statement-breakpoint
CREATE TYPE "public"."relay_point_status" AS ENUM('active', 'inactive', 'maintenance', 'full');--> statement-breakpoint
CREATE TYPE "public"."transporter_status" AS ENUM('ENCOURSE', 'LIBRE');--> statement-breakpoint
CREATE TYPE "public"."transporter_type" AS ENUM('MOTO', 'TAXI', 'AGENCEDEVOYAGES');--> statement-breakpoint
CREATE TYPE "public"."package_status" AS ENUM('created', 'ready_for_pickup', 'picked_up', 'in_transit', 'at_relay_point', 'out_for_delivery', 'delivered', 'failed_delivery', 'returned', 'lost');--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"transporter_id" uuid,
	"status" "delivery_status" DEFAULT 'created' NOT NULL,
	"started_at" timestamp,
	"estimated_end" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "delivery_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"step_type" "step_type" NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL,
	"responsible_id" uuid,
	"responsible_type" varchar(50),
	"location" text,
	"coordinates" varchar(100),
	"notes" text,
	"image_url" text,
	"signature" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"tracking_number" varchar(255),
	"status" "shipment_status" DEFAULT 'pending' NOT NULL,
	"carrier_name" varchar(100),
	"shipping_address" text NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"delivered_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "relay_points" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"representant_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"address" text NOT NULL,
	"latitude" numeric(10, 8),
	"longitude" numeric(11, 8),
	"capacity_weight" varchar(50) NOT NULL,
	"capacity_height" varchar(50) NOT NULL,
	"capacity_width" varchar(50) NOT NULL,
	"contact_person" varchar(255),
	"contact_phone" varchar(20),
	"contact_email" varchar(255),
	"status" "relay_point_status" DEFAULT 'active' NOT NULL,
	"opening_hours" text,
	"special_instructions" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transporters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"representant_id" uuid NOT NULL,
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
	"order_id" uuid NOT NULL,
	"seller_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"code" varchar(100) NOT NULL,
	"tracking_code" varchar(255) NOT NULL,
	"qr_code_url" text,
	"status" "package_status" DEFAULT 'created' NOT NULL,
	"relay_point_from_id" uuid,
	"relay_point_to_id" uuid,
	"transporter_id" uuid,
	"sender_name" varchar(255),
	"sender_phone" varchar(20),
	"recipient_name" varchar(255) NOT NULL,
	"recipient_phone" varchar(20) NOT NULL,
	"weight" varchar(50),
	"height" varchar(50),
	"width" varchar(50),
	"description" text,
	"special_instructions" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"delivered_at" timestamp,
	CONSTRAINT "packages_code_unique" UNIQUE("code"),
	CONSTRAINT "packages_tracking_code_unique" UNIQUE("tracking_code")
);
--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_transporter_id_transporters_id_fk" FOREIGN KEY ("transporter_id") REFERENCES "public"."transporters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_steps" ADD CONSTRAINT "delivery_steps_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_relay_point_from_id_relay_points_id_fk" FOREIGN KEY ("relay_point_from_id") REFERENCES "public"."relay_points"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_relay_point_to_id_relay_points_id_fk" FOREIGN KEY ("relay_point_to_id") REFERENCES "public"."relay_points"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_transporter_id_transporters_id_fk" FOREIGN KEY ("transporter_id") REFERENCES "public"."transporters"("id") ON DELETE no action ON UPDATE no action;