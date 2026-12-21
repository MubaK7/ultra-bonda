import { NextRequest, NextResponse } from "next/server";
import { canAccessStudio, getSessionUser } from "@/lib/auth";
import { readDb } from "@/lib/demo-store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || !canAccessStudio(user.role)) {
    return NextResponse.json({ error: "Studio staff access required." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = await readDb();
  const jobs = db.aiJobs.filter((j) => j.productId === id);
  const product = db.products.find((p) => p.id === id) || null;
  return NextResponse.json({ product, jobs });
}
