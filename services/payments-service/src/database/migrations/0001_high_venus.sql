ALTER TABLE "webhooks" ADD COLUMN "processing_result" text;--> statement-breakpoint
ALTER TABLE "webhooks" DROP COLUMN "processing_error";