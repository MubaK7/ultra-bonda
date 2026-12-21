-- Migration 3: Assets and AI Jobs
CREATE TYPE "AssetType" AS ENUM ('ORIGINAL_IMAGE', 'PROCESSED_IMAGE', 'MASK_IMAGE', 'MODEL_3D_GLB', 'VIDEO_360_MP4', 'VIDEO_POSTER');
CREATE TYPE "ViewAngle" AS ENUM ('FRONT', 'BACK', 'SIDE', 'DETAIL', 'THREE_D', 'VIDEO_360');
CREATE TYPE "JobStep" AS ENUM ('VALIDATE', 'DETECT_SEGMENT', 'CLEAN_IMAGE', 'CHECK_COVERAGE', 'RECONSTRUCT_3D', 'RENDER_VIDEO_360', 'DRAFT_DETAILS');
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'PROCESSING', 'SUCCEEDED', 'FAILED');

CREATE TABLE "assets" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "product_id" TEXT NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "type" "AssetType" NOT NULL,
  "view_angle" "ViewAngle" NOT NULL,
  "storage_key" TEXT NOT NULL,
  "public_url" TEXT,
  "mime_type" TEXT NOT NULL,
  "size_bytes" INTEGER NOT NULL DEFAULT 0,
  "ai_generated" BOOLEAN NOT NULL DEFAULT false,
  "approved" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "assets_product_id_type_idx" ON "assets"("product_id", "type");

CREATE TABLE "ai_jobs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "product_id" TEXT NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "step" "JobStep" NOT NULL,
  "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "max_attempts" INTEGER NOT NULL DEFAULT 3,
  "provider_ref" TEXT,
  "provider" TEXT,
  "error" TEXT,
  "is_permanent" BOOLEAN NOT NULL DEFAULT false,
  "result_json" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "ai_jobs_product_id_status_idx" ON "ai_jobs"("product_id", "status");
