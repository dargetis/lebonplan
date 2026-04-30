-- CreateEnum
CREATE TYPE "dispute_status" AS ENUM ('OPEN', 'MODERATOR_REQUESTED', 'RESOLVED_REFUND', 'RESOLVED_NORMAL');

-- CreateEnum
CREATE TYPE "dispute_resolution" AS ENUM ('REFUND', 'PARTIAL_REFUND', 'NORMAL');

-- AlterTable
ALTER TABLE "escrows" ADD COLUMN     "dispute_refund_amount" INTEGER;

-- CreateTable
CREATE TABLE "disputes" (
    "id" TEXT NOT NULL,
    "escrow_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "status" "dispute_status" NOT NULL DEFAULT 'OPEN',
    "description" TEXT NOT NULL,
    "evidences" TEXT NOT NULL DEFAULT '[]',
    "updates" TEXT NOT NULL DEFAULT '[]',
    "moderator_requested_at" TIMESTAMP(3),
    "resolved_at" TIMESTAMP(3),
    "resolved_by" TEXT,
    "resolution" "dispute_resolution",
    "resolution_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "disputes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "disputes_escrow_id_key" ON "disputes"("escrow_id");

-- AddForeignKey
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_escrow_id_fkey" FOREIGN KEY ("escrow_id") REFERENCES "escrows"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
