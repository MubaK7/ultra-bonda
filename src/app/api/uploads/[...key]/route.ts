import { NextRequest, NextResponse } from "next/server";
import { readLocalUpload } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const safeParts = key.filter((p) => p !== ".." && p !== ".");
  const storageKey = safeParts.join("/");
  const bytes = await readLocalUpload(storageKey);

  if (!bytes) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  const lower = storageKey.toLowerCase();
  const contentType = lower.endsWith(".png")
    ? "image/png"
    : lower.endsWith(".webp")
    ? "image/webp"
    : lower.endsWith(".glb")
    ? "model/gltf-binary"
    : lower.endsWith(".mp4")
    ? "video/mp4"
    : "image/jpeg";

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
