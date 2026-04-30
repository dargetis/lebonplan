-- CreateEnum
CREATE TYPE "public"."negotiation_status" AS ENUM ('PENDING', 'ONGOING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."message_type" AS ENUM ('USER', 'SYSTEM');

-- CreateEnum
CREATE TYPE "public"."coupon_status" AS ENUM ('ACTIVE', 'USED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."order_status" AS ENUM ('PENDING', 'PAYMENT_REQUESTED', 'PAYMENT_CONFIRMED', 'PARTIALLY_SHIPPED', 'PARTIALLY_DELIVERED', 'FULLY_DELIVERED', 'COMPLETED', 'CANCELLED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "public"."escrow_status" AS ENUM ('PENDING', 'FUNDS_LOCKED', 'SHIPPED', 'DELIVERED', 'FUNDS_RELEASED', 'DISPUTE', 'REFUNDED');

-- CreateTable
CREATE TABLE "public"."carts" (
    "id" TEXT NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."cart_items" (
    "id" TEXT NOT NULL,
    "cart_id" TEXT NOT NULL,
    "announce_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" INTEGER NOT NULL,
    "coupon_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."conversations" (
    "id" TEXT NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "archived_by_buyer" BOOLEAN NOT NULL DEFAULT false,
    "archived_by_seller" BOOLEAN NOT NULL DEFAULT false,
    "archived_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."negotiations" (
    "id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "announce_id" TEXT NOT NULL,
    "proposed_price" INTEGER NOT NULL,
    "status" "public"."negotiation_status" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "negotiations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."messages" (
    "id" TEXT NOT NULL,
    "conversation_id" TEXT NOT NULL,
    "sender_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "type" "public"."message_type" NOT NULL DEFAULT 'USER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."message_negotiations" (
    "id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "negotiation_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_negotiations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."message_coupons" (
    "id" TEXT NOT NULL,
    "message_id" TEXT NOT NULL,
    "coupon_id" TEXT NOT NULL,
    "coupon_version" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."negotiation_coupons" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "negotiation_id" TEXT NOT NULL,
    "final_price" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "status" "public"."coupon_status" NOT NULL DEFAULT 'ACTIVE',
    "used_at" TIMESTAMP(3),
    "used_in_order_id" TEXT,
    "update_history" TEXT NOT NULL DEFAULT '[]',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "negotiation_coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."orders" (
    "id" TEXT NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "total_amount" INTEGER NOT NULL,
    "status" "public"."order_status" NOT NULL DEFAULT 'PENDING',
    "buyer_phone" TEXT NOT NULL,
    "buyer_email" TEXT NOT NULL,
    "relay_point_id" TEXT NOT NULL,
    "buyer_address_id" TEXT NOT NULL,
    "calculated_routes_id" TEXT NOT NULL,
    "selected_route_ids" TEXT NOT NULL DEFAULT '{}',
    "items_total_amount" INTEGER NOT NULL,
    "total_logistics_cost" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."order_items" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "announce_id" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" INTEGER NOT NULL,
    "original_unit_price" INTEGER NOT NULL,
    "coupon_id" TEXT,
    "discount_amount" INTEGER NOT NULL DEFAULT 0,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."escrows" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "buyer_id" TEXT NOT NULL,
    "seller_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "public"."escrow_status" NOT NULL DEFAULT 'PENDING',
    "shipping_id" TEXT,
    "funds_locked_at" TIMESTAMP(3),
    "funds_released_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "escrows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "conversations_buyer_id_seller_id_key" ON "public"."conversations"("buyer_id", "seller_id");

-- CreateIndex
CREATE UNIQUE INDEX "message_negotiations_message_id_negotiation_id_key" ON "public"."message_negotiations"("message_id", "negotiation_id");

-- CreateIndex
CREATE UNIQUE INDEX "message_coupons_message_id_key" ON "public"."message_coupons"("message_id");

-- CreateIndex
CREATE UNIQUE INDEX "negotiation_coupons_code_key" ON "public"."negotiation_coupons"("code");

-- CreateIndex
CREATE UNIQUE INDEX "negotiation_coupons_negotiation_id_key" ON "public"."negotiation_coupons"("negotiation_id");

-- CreateIndex
CREATE UNIQUE INDEX "escrows_order_id_seller_id_key" ON "public"."escrows"("order_id", "seller_id");

-- AddForeignKey
ALTER TABLE "public"."cart_items" ADD CONSTRAINT "cart_items_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "public"."carts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."cart_items" ADD CONSTRAINT "cart_items_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."negotiation_coupons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."negotiations" ADD CONSTRAINT "negotiations_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."message_negotiations" ADD CONSTRAINT "message_negotiations_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."message_negotiations" ADD CONSTRAINT "message_negotiations_negotiation_id_fkey" FOREIGN KEY ("negotiation_id") REFERENCES "public"."negotiations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."message_coupons" ADD CONSTRAINT "message_coupons_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."message_coupons" ADD CONSTRAINT "message_coupons_coupon_id_fkey" FOREIGN KEY ("coupon_id") REFERENCES "public"."negotiation_coupons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."negotiation_coupons" ADD CONSTRAINT "negotiation_coupons_negotiation_id_fkey" FOREIGN KEY ("negotiation_id") REFERENCES "public"."negotiations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."escrows" ADD CONSTRAINT "escrows_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
