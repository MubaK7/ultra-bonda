-- Migration 1: Users, Roles, and Branches
CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'STUDIO_STAFF', 'BRANCH_STAFF', 'DELIVERY_STAFF', 'MANAGER');

CREATE TABLE "branches" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "slug" TEXT NOT NULL UNIQUE,
  "name_en" TEXT NOT NULL,
  "name_am" TEXT NOT NULL,
  "address_en" TEXT NOT NULL,
  "address_am" TEXT NOT NULL,
  "phone" TEXT,
  "hours_en" TEXT,
  "hours_am" TEXT,
  "latitude" DECIMAL(10, 7),
  "longitude" DECIMAL(10, 7),
  "verified" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "users" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL UNIQUE,
  "email" TEXT UNIQUE,
  "password_hash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'CUSTOMER',
  "branch_id" TEXT REFERENCES "branches"("id") ON DELETE SET NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
