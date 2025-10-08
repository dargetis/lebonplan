ALTER TABLE "deliveries" DROP CONSTRAINT "deliveries_origin_relay_point_id_relay_points_id_fk";
--> statement-breakpoint
ALTER TABLE "deliveries" DROP CONSTRAINT "deliveries_destination_relay_point_id_relay_points_id_fk";
--> statement-breakpoint
ALTER TABLE "deliveries" DROP COLUMN "origin_relay_point_id";--> statement-breakpoint
ALTER TABLE "deliveries" DROP COLUMN "destination_relay_point_id";