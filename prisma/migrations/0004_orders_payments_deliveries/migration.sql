-- Migration 4: Delivery Zones, Orders, Order Items, Payments, and Deliveries
CREATE TYPE "PaymentMethod" AS ENUM ('TELEBIRR', 'CASH_ON_DELIVERY');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'CONFIRMED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURNED');
CREATE TYPE "DeliveryStatus" AS ENUM ('ASSIGNED', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED');

CREATE TABLE "delivery_zones" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "city" TEXT NOT NULL,
  "area_en" TEXT NOT NULL,
  "area_am" TEXT NOT NULL,
  "fee_etb" DECIMAL(10, 2) NOT NULL,
  "estimated_days" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "orders" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "order_number" TEXT NOT NULL UNIQUE,
  "tracking_token" TEXT NOT NULL UNIQUE,
  "user_id" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
  "branch_id" TEXT NOT NULL REFERENCES "branches"("id"),
  "delivery_zone_id" TEXT REFERENCES "delivery_zones"("id") ON DELETE SET NULL,
  "customer_name" TEXT NOT NULL,
  "customer_phone" TEXT NOT NULL,
  "shipping_address" TEXT NOT NULL,
  "subtotal_etb" DECIMAL(12, 2) NOT NULL,
  "delivery_fee_etb" DECIMAL(10, 2) NOT NULL,
  "total_etb" DECIMAL(12, 2) NOT NULL,
  "payment_method" "PaymentMethod" NOT NULL,
  "payment_status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "orders_status_payment_status_idx" ON "orders"("status", "payment_status");

CREATE TABLE "order_items" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "order_id" TEXT NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "variant_id" TEXT NOT NULL REFERENCES "variants"("id"),
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "unit_price_etb" DECIMAL(12, 2) NOT NULL
);

CREATE TABLE "payments" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "order_id" TEXT NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "provider" TEXT NOT NULL,
  "merchant_order_id" TEXT NOT NULL UNIQUE,
  "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "amount_etb" DECIMAL(12, 2) NOT NULL,
  "raw_response" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "deliveries" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "order_id" TEXT NOT NULL UNIQUE REFERENCES "orders"("id") ON DELETE CASCADE,
  "staff_id" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
  "address" TEXT NOT NULL,
  "status" "DeliveryStatus" NOT NULL DEFAULT 'ASSIGNED',
  "cash_collected_etb" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "notes" TEXT,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
