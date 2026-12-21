import { NextResponse } from "next/server";
import { getSessionUser, isStaffRole } from "@/lib/auth";
import { readDb } from "@/lib/demo-store";
import { formatSantimToEtb, parseEtbToSantim } from "@/lib/pricing";

export async function GET() {
  const user = await getSessionUser();
  if (!user || !isStaffRole(user.role)) {
    return NextResponse.json({ error: "Staff access required." }, { status: 401 });
  }

  const db = await readDb();
  let totalRevenueSantim = BigInt(0);
  const byBranch: Record<string, bigint> = {};
  const byPayment: Record<string, bigint> = { TELEBIRR: BigInt(0), CASH_ON_DELIVERY: BigInt(0) };
  const byProduct: Record<string, { name: string; qty: number; revenueSantim: bigint }> = {};
  const bySize: Record<string, number> = {};
  const byDay: Record<string, bigint> = {};

  for (const ord of db.orders) {
    if (ord.status === "CANCELLED" || ord.status === "RETURNED") continue;
    const totalS = parseEtbToSantim(ord.totalEtb);
    totalRevenueSantim += totalS;

    byBranch[ord.branchId] = (byBranch[ord.branchId] || BigInt(0)) + totalS;
    byPayment[ord.paymentMethod] = (byPayment[ord.paymentMethod] || BigInt(0)) + totalS;

    const day = ord.createdAt.slice(0, 10);
    byDay[day] = (byDay[day] || BigInt(0)) + totalS;

    for (const item of ord.items) {
      const pName = item.productNameEn || item.variantId;
      if (!byProduct[pName]) {
        byProduct[pName] = { name: pName, qty: 0, revenueSantim: BigInt(0) };
      }
      byProduct[pName].qty += item.quantity;
      byProduct[pName].revenueSantim += parseEtbToSantim(item.unitPriceEtb) * BigInt(item.quantity);

      const sz = item.size || "—";
      bySize[sz] = (bySize[sz] || 0) + item.quantity;
    }
  }

  const lowStockAlerts = db.stock
    .filter((s) => s.quantity - s.reserved <= 2)
    .map((s) => {
      const variant = db.variants.find((v) => v.id === s.variantId);
      const product = variant ? db.products.find((p) => p.id === variant.productId) : null;
      const branch = db.branches.find((b) => b.id === s.branchId);
      return {
        variantId: s.variantId,
        sku: variant?.sku || s.variantId,
        productName: product?.nameEn || "Unknown",
        size: variant?.size || "-",
        branchName: branch?.nameEn || s.branchId,
        available: s.quantity - s.reserved,
      };
    });

  return NextResponse.json({
    totalOrders: db.orders.length,
    totalRevenueEtb: formatSantimToEtb(totalRevenueSantim),
    byBranch: Object.entries(byBranch).map(([branchId, amt]) => ({
      branchId,
      name: db.branches.find((b) => b.id === branchId)?.nameEn || branchId,
      revenueEtb: formatSantimToEtb(amt),
    })),
    byPayment: Object.entries(byPayment).map(([method, amt]) => ({
      method,
      revenueEtb: formatSantimToEtb(amt),
    })),
    byProduct: Object.values(byProduct).map((p) => ({
      name: p.name,
      qty: p.qty,
      revenueEtb: formatSantimToEtb(p.revenueSantim),
    })),
    bySize: Object.entries(bySize).map(([size, qty]) => ({ size, qty })),
    byDay: Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amt]) => ({ date, revenueEtb: formatSantimToEtb(amt) })),
    lowStockAlerts,
  });
}
