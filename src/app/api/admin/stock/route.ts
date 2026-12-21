import { NextRequest, NextResponse } from "next/server";
import { canManageStock, getSessionUser } from "@/lib/auth";
import { updateBranchStock } from "@/lib/demo-store";

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !canManageStock(user.role)) {
    return NextResponse.json({ error: "Branch staff or manager access required." }, { status: 401 });
  }

  try {
    const { variantId, branchId, quantity } = (await req.json()) as {
      variantId: string;
      branchId: string;
      quantity: number;
    };
    const stock = await updateBranchStock({
      variantId,
      branchId,
      quantity: Number(quantity),
      actorUserId: user.id,
    });
    return NextResponse.json({ stock });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update stock" },
      { status: 400 }
    );
  }
}
