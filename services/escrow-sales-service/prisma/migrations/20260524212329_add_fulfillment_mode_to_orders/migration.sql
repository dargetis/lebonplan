-- CreateEnum
CREATE TYPE "fulfillment_mode" AS ENUM ('MANUAL', 'LOGISTICS');

-- AlterTable: add fulfillment_mode column with default LOGISTICS (backfills existing orders)
ALTER TABLE "orders"
    ADD COLUMN "fulfillment_mode" "fulfillment_mode" NOT NULL DEFAULT 'LOGISTICS';

-- AlterTable: make logistics-only fields optional so MANUAL orders can omit them
ALTER TABLE "orders"
    ALTER COLUMN "relay_point_id" DROP NOT NULL,
    ALTER COLUMN "buyer_address_id" DROP NOT NULL,
    ALTER COLUMN "calculated_routes_id" DROP NOT NULL;
