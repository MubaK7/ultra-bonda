import fs from "fs/promises";
import path from "path";

/**
 * Storage layout matching Section 5.2 of the Ultra Bonda spec:
 * - originals/   (Uploaded raw photos — private, signed URLs for staff)
 * - processed/   (Cut-outs & clean product images — public after publishing)
 * - models/      (GLB 3D files — public after publishing)
 * - videos/      (MP4 360° videos & poster images — public after publishing)
 *
 * Uses local filesystem under ./data/uploads when S3 credentials are absent,
 * and documents the S3/R2 adapter interface for production.
 */

export type StorageFolder = "originals" | "processed" | "models" | "videos";

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

export function isS3Configured(): boolean {
  return Boolean(
    process.env.S3_ENDPOINT &&
      process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
  );
}

export function validateImageUpload(mimeType: string, sizeBytes: number): {
  ok: boolean;
  error?: string;
} {
  if (!ALLOWED_IMAGE_MIME.has(mimeType.toLowerCase())) {
    return {
      ok: false,
      error: `Unsupported file type "${mimeType}". Allowed: JPEG, PNG, WebP, HEIC.`,
    };
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `File size must be between 1 byte and 15 MB.`,
    };
  }
  return { ok: true };
}

export function buildStorageKey(folder: StorageFolder, productId: string, filename: string): string {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").toLowerCase();
  const stamp = Date.now();
  return `${folder}/${productId}/${stamp}-${safeName}`;
}

export async function saveLocalUpload(
  storageKey: string,
  data: Buffer
): Promise<{ storageKey: string; publicUrl: string }> {
  const publicBase = path.join(process.cwd(), "public", "uploads");
  const fullPath = path.join(publicBase, storageKey);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, data);
  return {
    storageKey,
    publicUrl: `/uploads/${storageKey.replace(/\\/g, "/")}`,
  };
}

export async function readLocalUpload(storageKey: string): Promise<Buffer | null> {
  try {
    const publicBase = path.join(process.cwd(), "public", "uploads");
    const fullPath = path.join(publicBase, storageKey);
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}
