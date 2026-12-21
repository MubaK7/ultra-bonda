import { NextRequest, NextResponse } from "next/server";
import { canAccessStudio, getSessionUser } from "@/lib/auth";
import { hydrateProduct, nowIso, uid, withTransaction } from "@/lib/demo-store";
import { buildStorageKey, saveLocalUpload, validateImageUpload } from "@/lib/storage";
import { ViewAngle } from "@/lib/types";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !canAccessStudio(user.role)) {
    return NextResponse.json({ error: "Studio staff access required." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const viewAngleRaw = String(formData.get("viewAngle") || "FRONT").toUpperCase();
    const productIdParam = formData.get("productId") ? String(formData.get("productId")) : null;
    const garmentHint = String(formData.get("garmentHint") || "").trim();

    if (!file) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const validation = validateImageUpload(file.type || "image/jpeg", file.size);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const allowedAngles: ViewAngle[] = ["FRONT", "BACK", "SIDE", "DETAIL"];
    const viewAngle: ViewAngle = allowedAngles.includes(viewAngleRaw as ViewAngle)
      ? (viewAngleRaw as ViewAngle)
      : "FRONT";

    const bytes = Buffer.from(await file.arrayBuffer());
    const targetProductId = productIdParam || uid("prod");
    const storageKey = buildStorageKey("originals", targetProductId, file.name);
    const saved = await saveLocalUpload(storageKey, bytes);

    const product = await withTransaction((db) => {
      let existing = db.products.find((p) => p.id === targetProductId);
      const now = nowIso();
      if (!existing) {
        existing = {
          id: targetProductId,
          slug: `draft-${targetProductId}`,
          categoryId: db.categories[0]?.id || "cat_essentials",
          nameEn: garmentHint || "New Studio Draft",
          nameAm: garmentHint ? `${garmentHint} (ረቂቅ)` : "አዲስ የስቱዲዮ ረቂቅ",
          descriptionEn: "",
          descriptionAm: "",
          fabric: null,
          brand: null,
          measurements: null,
          careNotes: null,
          priceEtb: "0.00",
          compareAtEtb: null,
          status: "DRAFT",
          featured: false,
          isNewArrival: true,
          isDemoData: process.env.DEMO_MODE === "true",
          hasApproved3D: false,
          createdAt: now,
          updatedAt: now,
        };
        db.products.unshift(existing);
      } else {
        existing.updatedAt = now;
      }

      db.assets.push({
        id: uid("ast"),
        productId: existing.id,
        type: "ORIGINAL_IMAGE",
        viewAngle,
        storageKey: saved.storageKey,
        publicUrl: saved.publicUrl,
        mimeType: file.type || "image/jpeg",
        sizeBytes: file.size,
        aiGenerated: false,
        approved: false,
        createdAt: now,
      });

      db.auditLogs.unshift({
        id: uid("log"),
        userId: user.id,
        action: "STUDIO_UPLOAD",
        entity: "product",
        entityId: existing.id,
        details: { viewAngle, filename: file.name, sizeBytes: file.size },
        createdAt: now,
      });

      return hydrateProduct(db, existing);
    });

    return NextResponse.json({ product, uploadedUrl: saved.publicUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
