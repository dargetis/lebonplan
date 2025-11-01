ALTER TABLE "deliveries" DROP CONSTRAINT "deliveries_transporter_id_transporters_id_fk";
--> statement-breakpoint
ALTER TABLE "deliveries" DROP COLUMN "transporter_id";