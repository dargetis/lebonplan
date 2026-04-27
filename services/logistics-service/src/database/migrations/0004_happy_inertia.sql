ALTER TABLE "transporters" ALTER COLUMN "zones" SET DATA TYPE jsonb USING zones::jsonb;--> statement-breakpoint
ALTER TABLE "transporters" ALTER COLUMN "zones" SET DEFAULT '[]'::jsonb;