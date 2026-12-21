import { NextRequest, NextResponse } from "next/server";
import { canManageDeliveries, getSessionUser } from "@/lib/auth";
import { readDb, updateOrderAndDelivery } from "@/lib/demo-store";
import { DeliveryStatus, OrderStatus, PaymentStatus } from "@/lib/types";

export async function GET() {
  const user = await getSessionUser();
  if (!user || !canManageDeliveries(user.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 401 });
  }
  const db = await readDb();
  const deliveryStaff = db.users
    .filter((u) => u.role === "DELIVERY_STAFF" || u.role === "MANAGER")
    .map((u) => ({ id: u.id, name: u.name, role: u.role }));
  return NextResponse.json({
    orders: db.orders,
    branches: db.branches,
    deliveryStaff,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !canManageDeliveries(user.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      orderId: string;
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      deliveryStatus?: DeliveryStatus;
      cashCollectedEtb?: string;
      staffId?: string | null;
    };
    const order = await updateOrderAndDelivery({
      ...body,
      actorUserId: user.id,
    });
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order" },
      { status: 400 }
    );
  }
}
