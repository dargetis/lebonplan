/*
  Warnings:

  - You are about to drop the column `shipping_id` on the `escrows` table. All the data in the column will be lost.

*/
-- AlterEnum
ALTER TYPE "escrow_status" ADD VALUE 'PARTIALLY_DELIVERED';

-- AlterTable
ALTER TABLE "escrows" DROP COLUMN "shipping_id",
ADD COLUMN     "delivery_ids" TEXT[] DEFAULT ARRAY[]::TEXT[];
