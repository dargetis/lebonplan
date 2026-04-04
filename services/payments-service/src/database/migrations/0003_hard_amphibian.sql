ALTER TABLE "payments" ADD COLUMN "phone_number" varchar(32) NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "attempt_count" integer DEFAULT 1 NOT NULL;