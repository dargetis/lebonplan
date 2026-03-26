ALTER TABLE "pricing_versions" DROP CONSTRAINT "pricing_versions_family_scope_version_unique";--> statement-breakpoint
DROP INDEX "pricing_versions_lookup_idx";--> statement-breakpoint
ALTER TABLE "pricing_versions" ADD COLUMN "scope" varchar(512) NOT NULL;--> statement-breakpoint
CREATE INDEX "pricing_versions_lookup_idx" ON "pricing_versions" USING btree ("family","scope","status","version");--> statement-breakpoint
ALTER TABLE "pricing_versions" DROP COLUMN "scope_type";--> statement-breakpoint
ALTER TABLE "pricing_versions" DROP COLUMN "scope_id";--> statement-breakpoint
ALTER TABLE "pricing_versions" ADD CONSTRAINT "pricing_versions_family_scope_version_unique" UNIQUE("family","scope","version");--> statement-breakpoint
DROP TYPE "public"."pricing_scope_type";