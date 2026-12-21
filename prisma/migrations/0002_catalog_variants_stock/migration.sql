-- Migration 2: Categories, Products, Variants, and Stock
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PROCESSING', 'NEEDS_ANGLES', 'READY_FOR_REVIEW', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE "categories" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "slug" TEXT NOT NULL UNIQUE,
  "name_en" TEXT NOT NULL,
  "name_am" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "products" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "slug" TEXT NOT NULL UNIQUE,
  "category_id" TEXT NOT NULL REFERENCES "categories"("id"),
  "name_en" TEXT NOT NULL,
  "name_am" TEXT NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_am" TEXT NOT NULL,
  "fabric" TEXT,
  "brand" TEXT,
  "measurements" TEXT,
  "care_notes" TEXT,
  "price_etb" DECIMAL(12, 2) NOT NULL,
  "compare_at_etb" DECIMAL(12, 2),
  "status" "ProductStatus" NOT NULL DEFAULT 'DRAFT',
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "is_new_arrival" BOOLEAN NOT NULL DEFAULT true,
  "is_demo_data" BOOLEAN NOT NULL DEFAULT false,
  "has_approved_3d" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "products_status_featured_idx" ON "products"("status", "featured");

CREATE TABLE "variants" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "product_id" TEXT NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "size" TEXT NOT NULL,
  "color" TEXT NOT NULL,
  "color_hex" TEXT NOT NULL DEFAULT '#111111',
  "sku" TEXT NOT NULL UNIQUE,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("product_id", "size", "color")
);

CREATE TABLE "stock" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "variant_id" TEXT NOT NULL REFERENCES "variants"("id") ON DELETE CASCADE,
  "branch_id" TEXT NOT NULL REFERENCES "branches"("id") ON DELETE CASCADE,
  "quantity" INTEGER NOT NULL DEFAULT 0 CHECK ("quantity" >= 0),
  "reserved" INTEGER NOT NULL DEFAULT 0 CHECK ("reserved" >= 0),
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("variant_id", "branch_id")
);
