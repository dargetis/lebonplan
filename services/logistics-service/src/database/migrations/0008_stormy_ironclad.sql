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
ALTER TABLE "relay_point_transporter" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "relay_point_transporter" CASCADE;--> statement-breakpoint
ALTER TABLE "agency_pricings" RENAME COLUMN "transporter_id" TO "agency_id";--> statement-breakpoint
ALTER TABLE "agency_pricings" DROP CONSTRAINT "agency_pricings_transporter_id_transporters_id_fk";
--> statement-breakpoint
ALTER TABLE "transporters" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."transporter_type";--> statement-breakpoint
CREATE TYPE "public"."transporter_type" AS ENUM('TAXI', 'MOTO', 'VELO', 'CARGO', 'BUS', 'CAMION');--> statement-breakpoint
ALTER TABLE "transporters" ALTER COLUMN "type" SET DATA TYPE "public"."transporter_type" USING "type"::"public"."transporter_type";--> statement-breakpoint
DROP INDEX "agency_pricings_transporter_idx";--> statement-breakpoint
ALTER TABLE "agency_relay_point" ADD CONSTRAINT "agency_relay_point_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_relay_point" ADD CONSTRAINT "agency_relay_point_relay_point_id_relay_points_id_fk" FOREIGN KEY ("relay_point_id") REFERENCES "public"."relay_points"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_transporter" ADD CONSTRAINT "agency_transporter_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_transporter" ADD CONSTRAINT "agency_transporter_transporter_id_transporters_id_fk" FOREIGN KEY ("transporter_id") REFERENCES "public"."transporters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_pricings" ADD CONSTRAINT "agency_pricings_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agency_pricings_agency_idx" ON "agency_pricings" USING btree ("agency_id");