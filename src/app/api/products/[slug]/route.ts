import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug, readDb } from "@/lib/demo-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  const db = await readDb();
  return NextResponse.json({ product, branches: db.branches });
}
