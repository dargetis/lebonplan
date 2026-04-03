/*
  Warnings:

  - The values [FUNDS_RELEASED] on the enum `escrow_status` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `funds_released_at` on the `escrows` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "escrow_status_new" AS ENUM ('PENDING', 'FUNDS_LOCKED', 'SHIPPED', 'DELIVERED', 'UNDER_REVIEW', 'READY_FOR_SETTLEMENT', 'SETTLEMENT_IN_PROGRESS', 'SETTLED', 'DISPUTE', 'REFUNDED');
ALTER TABLE "public"."escrows" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "escrows" ALTER COLUMN "status" TYPE "escrow_status_new" USING ("status"::text::"escrow_status_new");
ALTER TYPE "escrow_status" RENAME TO "escrow_status_old";
ALTER TYPE "escrow_status_new" RENAME TO "escrow_status";
DROP TYPE "public"."escrow_status_old";
ALTER TABLE "escrows" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- AlterTable
ALTER TABLE "escrows" DROP COLUMN "funds_released_at",
ADD COLUMN     "ready_for_settlement_at" TIMESTAMP(3),
ADD COLUMN     "settled_at" TIMESTAMP(3),
ADD COLUMN     "settlement_started_at" TIMESTAMP(3),
ADD COLUMN     "under_review_at" TIMESTAMP(3);
