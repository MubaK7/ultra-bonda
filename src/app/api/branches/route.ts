import { NextResponse } from "next/server";
import { readDb } from "@/lib/demo-store";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    branches: db.branches,
    deliveryZones: db.deliveryZones.filter((z) => z.active),
  });
}
