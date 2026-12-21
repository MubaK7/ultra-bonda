import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createOrderAtomic } from "@/lib/demo-store";

const createOrderSchema = z.object({
  branchId: z.string().min(1),
  deliveryZoneId: z.string().optional().nullable(),
  customerName: z.string().min(2).max(120),
  customerPhone: z.string().min(9).max(20),
  shippingAddress: z.string().min(5).max(300),
  paymentMethod: z.enum(["TELEBIRR", "CASH_ON_DELIVERY"]),
  notes: z.string().max(400).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().positive().max(20),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order details", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const result = await createOrderAtomic(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create order" },
      { status: 409 }
    );
  }
}
