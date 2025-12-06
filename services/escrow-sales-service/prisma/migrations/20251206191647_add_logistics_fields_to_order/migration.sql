/*
  Warnings:

  - Added the required column `buyer_address_id` to the `orders` table without a default value. This is not possible if the table is not empty.
  - Added the required column `calculated_routes_id` to the `orders` table without a default value. This is not possible if the table is not empty.
  - Added the required column `items_total_amount` to the `orders` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_logistics_cost` to the `orders` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."orders" ADD COLUMN     "buyer_address_id" TEXT NOT NULL,
ADD COLUMN     "calculated_routes_id" TEXT NOT NULL,
ADD COLUMN     "items_total_amount" INTEGER NOT NULL,
ADD COLUMN     "selected_route_ids" TEXT NOT NULL DEFAULT '{}',
ADD COLUMN     "total_logistics_cost" INTEGER NOT NULL;
