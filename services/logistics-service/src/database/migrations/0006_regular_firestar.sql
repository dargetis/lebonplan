ALTER TABLE "kyc_documents" ALTER COLUMN "document_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."kyc_document_type";--> statement-breakpoint
CREATE TYPE "public"."kyc_document_type" AS ENUM('IDENTITY_FRONT', 'IDENTITY_BACK', 'SELFIE', 'DRIVING_LICENSE', 'VEHICLE_PHOTO', 'SHOP_FRONT_PHOTO', 'SHOP_INTERIOR_PHOTO', 'SIGNED_CONTRACT');--> statement-breakpoint
ALTER TABLE "kyc_documents" ALTER COLUMN "document_type" SET DATA TYPE "public"."kyc_document_type" USING "document_type"::"public"."kyc_document_type";--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "deposit_city" varchar(100) DEFAULT '' NOT NULL;