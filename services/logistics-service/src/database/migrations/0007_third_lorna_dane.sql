ALTER TABLE "relay_point_transporter" DROP CONSTRAINT "relay_point_transporter_relay_point_id_transporter_id_unique";--> statement-breakpoint
ALTER TABLE "relay_point_transporter" ADD CONSTRAINT "relay_point_transporter_relay_point_id_transporter_id_pk" PRIMARY KEY("relay_point_id","transporter_id");--> statement-breakpoint
ALTER TABLE "relay_point_transporter" DROP COLUMN "id";--> statement-breakpoint
ALTER TABLE "relay_point_transporter" DROP COLUMN "created_at";--> statement-breakpoint
ALTER TABLE "relay_point_transporter" DROP COLUMN "updated_at";