import { NextRequest, NextResponse } from "next/server";
import { getProducts, readDb } from "@/lib/demo-store";
import { ensureFreshTelegramSync } from "@/lib/telegram-sync";
import { ProductStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    await ensureFreshTelegramSync();
    const sp = req.nextUrl.searchParams;
    const statusParam = (sp.get("status") || "PUBLISHED") as ProductStatus | "ALL";
    const maxPriceRaw = sp.get("maxPrice");
    const products = await getProducts({
      status: statusParam,
      q: sp.get("q") || undefined,
      category: sp.get("category") || undefined,
      size: sp.get("size") || undefined,
      color: sp.get("color") || undefined,
      branchId: sp.get("branchId") || undefined,
      maxPrice: maxPriceRaw ? Number(maxPriceRaw) : undefined,
      featured: sp.get("featured") === "true" ? true : undefined,
    });
    const db = await readDb();
    return NextResponse.json({
      products,
      categories: db.categories,
      branches: db.branches,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products" },
      { status: 500 }
    );
  }
}
