import { NextRequest, NextResponse } from "next/server";
import { canAccessStudio, getSessionUser } from "@/lib/auth";
import { hydrateProduct, nowIso, uid, withTransaction } from "@/lib/demo-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || !canAccessStudio(user.role)) {
    return NextResponse.json({ error: "Studio staff access required." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as {
    nameEn: string;
    nameAm: string;
    descriptionEn: string;
    descriptionAm: string;
    categoryId?: string;
    priceEtb: string;
    fabric?: string | null;
    brand?: string | null;
    measurements?: string | null;
    careNotes?: string | null;
    approve3D?: boolean;
    featured?: boolean;
    sizes?: string[];
    colorName?: string;
    colorHex?: string;
    initialStockPerBranch?: number;
  };

  if (!body.nameEn || !body.priceEtb || !/^\d+(\.\d{1,2})?$/.test(String(body.priceEtb))) {
    return NextResponse.json(
      { error: "Valid English name and ETB decimal price are required." },
      { status: 400 }
    );
  }

  try {
    const published = await withTransaction((db) => {
      const product = db.products.find((p) => p.id === id);
      if (!product) throw new Error("Product not found.");

      const now = nowIso();
      const baseSlug = body.nameEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      product.slug = `${baseSlug}-${product.id.slice(-4)}`;
      product.nameEn = body.nameEn.trim();
      product.nameAm = (body.nameAm || body.nameEn).trim();
      product.descriptionEn = (body.descriptionEn || "").trim();
      product.descriptionAm = (body.descriptionAm || body.descriptionEn || "").trim();
      if (body.categoryId) product.categoryId = body.categoryId;
      product.priceEtb = Number(body.priceEtb).toFixed(2);
      product.fabric = body.fabric?.trim() || null;
      product.brand = body.brand?.trim() || null;
      product.measurements = body.measurements?.trim() || null;
      product.careNotes = body.careNotes?.trim() || null;
      product.featured = Boolean(body.featured);
      product.hasApproved3D = Boolean(body.approve3D);
      product.status = "PUBLISHED";
      product.updatedAt = now;

      // Mark assets approved (or reject 3D if staff publishes photos-only)
      for (const a of db.assets.filter((x) => x.productId === id)) {
        if (a.type === "MODEL_3D_GLB" || a.type === "VIDEO_360_MP4") {
          a.approved = Boolean(body.approve3D);
        } else if (a.type === "PROCESSED_IMAGE") {
          a.approved = true;
        }
      }

      // Ensure variants & initial branch stock exist
      const existingVars = db.variants.filter((v) => v.productId === id);
      if (existingVars.length === 0) {
        const sizes = body.sizes && body.sizes.length > 0 ? body.sizes : ["S", "M", "L", "XL"];
        const color = body.colorName?.trim() || "Studio Color";
        const colorHex = body.colorHex || "#6B0F2B";
        const qty = Number.isInteger(body.initialStockPerBranch) ? body.initialStockPerBranch! : 3;

        for (const sz of sizes) {
          const variantId = uid("var");
          db.variants.push({
            id: variantId,
            productId: id,
            size: sz,
            color,
            colorHex,
            sku: `UB-${product.id.slice(-4).toUpperCase()}-${sz}`,
          });
          for (const br of db.branches) {
            db.stock.push({
              variantId,
              branchId: br.id,
              quantity: qty,
              reserved: 0,
            });
          }
        }
      }

      db.auditLogs.unshift({
        id: uid("log"),
        userId: user.id,
        action: "PRODUCT_PUBLISHED",
        entity: "product",
        entityId: product.id,
        details: { approve3D: product.hasApproved3D, priceEtb: product.priceEtb },
        createdAt: now,
      });

      return hydrateProduct(db, product);
    });

    return NextResponse.json({ product: published });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Publish failed" },
      { status: 400 }
    );
  }
}
