ALTER TABLE "transporters" ALTER COLUMN "zones" SET DATA TYPE jsonb;--> statement-breakpoint
ALTER TABLE "transporters" ALTER COLUMN "zones" SET DEFAULT '[]'::jsonb;