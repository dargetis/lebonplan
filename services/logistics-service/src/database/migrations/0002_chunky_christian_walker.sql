ALTER TABLE "packages" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "packages" ALTER COLUMN "status" SET DEFAULT 'CREATED'::text;--> statement-breakpoint
DROP TYPE "public"."package_status";--> statement-breakpoint
CREATE TYPE "public"."package_status" AS ENUM('CREATED', 'DELIVERED', 'RETURNED');--> statement-breakpoint
ALTER TABLE "packages" ALTER COLUMN "status" SET DEFAULT 'CREATED'::"public"."package_status";--> statement-breakpoint
ALTER TABLE "packages" ALTER COLUMN "status" SET DATA TYPE "public"."package_status" USING "status"::"public"."package_status";