import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/demo-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = req.nextUrl.searchParams.get("token");
  const db = await readDb();
  const order = db.orders.find(
    (o) => o.id === id || o.orderNumber.toLowerCase() === id.toLowerCase()
  );

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (!token || order.trackingToken !== token) {
    // Allow lookup by exact tracking token in the query param for security
    return NextResponse.json(
      { error: "Valid tracking token required to view order details." },
      { status: 403 }
    );
  }

  const branch = db.branches.find((b) => b.id === order.branchId) || null;
  const zone = order.deliveryZoneId
    ? db.deliveryZones.find((z) => z.id === order.deliveryZoneId) || null
    : null;

  return NextResponse.json({ order, branch, zone });
}
