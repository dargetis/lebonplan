CREATE TYPE "public"."cashout_status" AS ENUM('requested', 'processing', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."wallet_owner_type" AS ENUM('SYSTEM', 'USER', 'TRANSPORTER', 'AGENCY', 'RELAY_POINT');--> statement-breakpoint
CREATE TYPE "public"."wallet_currency" AS ENUM('XAF');--> statement-breakpoint
CREATE TYPE "public"."wallet_transaction_direction" AS ENUM('IN', 'OUT');--> statement-breakpoint
CREATE TYPE "public"."wallet_transaction_status" AS ENUM('pending', 'completed', 'failed', 'cancelled');--> statement-breakpoint
CREATE TABLE "cashouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" varchar(32) NOT NULL,
	"owner_type" "wallet_owner_type" NOT NULL,
	"owner_id" varchar(255) NOT NULL,
	"cashout_method" "payment_method" NOT NULL,
	"phone_number" varchar(32) NOT NULL,
	"amount" integer NOT NULL,
	"fee_amount" integer DEFAULT 0 NOT NULL,
	"net_amount" integer NOT NULL,
	"currency" "wallet_currency" DEFAULT 'XAF' NOT NULL,
	"external_cashout_id" varchar(255),
	"transaction_id" varchar(255),
	"status" "cashout_status" DEFAULT 'requested' NOT NULL,
	"description" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"failure_reason" text,
	"requested_at" timestamp DEFAULT now() NOT NULL,
	"processed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cashouts_reference_unique" UNIQUE("reference"),
	CONSTRAINT "cashouts_external_id_unique" UNIQUE("cashout_method","external_cashout_id"),
	CONSTRAINT "positive_cashout_amount" CHECK ("cashouts"."amount" > 0),
	CONSTRAINT "non_negative_cashout_fee" CHECK ("cashouts"."fee_amount" >= 0),
	CONSTRAINT "positive_cashout_net_amount" CHECK ("cashouts"."net_amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "wallets" (
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"owner_type" "wallet_owner_type" NOT NULL,
	"owner_id" varchar(255) NOT NULL,
	"currency" "wallet_currency" DEFAULT 'XAF' NOT NULL,
	"available_balance" integer DEFAULT 0 NOT NULL,
	"pending_balance" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "wallets_owner_type_owner_id_currency_pk" PRIMARY KEY("owner_type","owner_id","currency"),
	CONSTRAINT "wallets_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_type" "wallet_owner_type" NOT NULL,
	"owner_id" varchar(255) NOT NULL,
	"currency" "wallet_currency" DEFAULT 'XAF' NOT NULL,
	"direction" "wallet_transaction_direction" NOT NULL,
	"amount" integer NOT NULL,
	"type" varchar(100) NOT NULL,
	"status" "wallet_transaction_status" DEFAULT 'pending' NOT NULL,
	"label" varchar(255) NOT NULL,
	"balance_after" integer DEFAULT 0 NOT NULL,
	"from_wallet_id" uuid,
	"to_wallet_id" uuid,
	"reference_type" varchar(100) NOT NULL,
	"reference_id" varchar(255) NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"occurred_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "transactions_reference_unique" UNIQUE("owner_type","owner_id","reference_type","reference_id","type")
);
--> statement-breakpoint
CREATE INDEX "idx_cashouts_owner_status" ON "cashouts" USING btree ("owner_type","owner_id","status");--> statement-breakpoint
CREATE INDEX "idx_cashouts_reference" ON "cashouts" USING btree ("reference");--> statement-breakpoint
CREATE INDEX "idx_cashouts_method" ON "cashouts" USING btree ("cashout_method","status");--> statement-breakpoint
CREATE INDEX "idx_wallets_owner" ON "wallets" USING btree ("owner_type","owner_id");--> statement-breakpoint
CREATE INDEX "idx_transactions_owner_occurred" ON "transactions" USING btree ("owner_type","owner_id","occurred_at");--> statement-breakpoint
CREATE INDEX "idx_transactions_reference" ON "transactions" USING btree ("reference_type","reference_id");--> statement-breakpoint
CREATE INDEX "idx_transactions_flow" ON "transactions" USING btree ("from_wallet_id","to_wallet_id");