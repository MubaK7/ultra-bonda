import { describe, it, expect, beforeEach } from "vitest";
import fs from "fs/promises";
import path from "path";
import {
  applyTelebirrNotification,
  createOrderAtomic,
  readDb,
  withTransaction,
} from "@/lib/demo-store";
import { signTelebirrPayload } from "@/lib/telebirr";

import os from "os";

const DB_FILE = path.join(os.tmpdir(), "ultra-bonda-vitest-db.json");

describe("Order concurrency & Telebirr webhook idempotency", () => {
  beforeEach(async () => {
    await fs.rm(DB_FILE, { force: true });
    // Initialize fresh seeded DB
    await readDb();
  });

  it("prevents two customers from both buying the last item in stock", async () => {
    // Force stock of var_bj_xl at br_megenagna to exactly 1
    await withTransaction((db) => {
      const s = db.stock.find(
        (x) => x.variantId === "var_bj_xl" && x.branchId === "br_megenagna"
      )!;
      s.quantity = 1;
      s.reserved = 0;
    });

    const req = (name: string) =>
      createOrderAtomic({
        branchId: "br_megenagna",
        deliveryZoneId: "dz_bole",
        customerName: name,
        customerPhone: "+251911223344",
        shippingAddress: "Bole, Addis Ababa",
        paymentMethod: "CASH_ON_DELIVERY",
        items: [{ variantId: "var_bj_xl", quantity: 1 }],
      });

    const results = await Promise.allSettled([req("Customer A"), req("Customer B")]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });

  it("rejects forged Telebirr webhooks and safely ignores repeated notifications", async () => {
    const { order, telebirrCheckout } = await createOrderAtomic({
      branchId: "br_megenagna",
      deliveryZoneId: "dz_bole",
      customerName: "Telebirr Tester",
      customerPhone: "+251911998877",
      shippingAddress: "Megenagna, Addis Ababa",
      paymentMethod: "TELEBIRR",
      items: [{ variantId: "var_gs_m", quantity: 1 }],
    });

    const merchantOrderId = telebirrCheckout!.merchantOrderId;

    // 1. Forged signature must be rejected
    const forged = await applyTelebirrNotification({
      payload: { merchant_order_id: merchantOrderId, trade_status: "SUCCESS" },
      signature: "forged-invalid-signature",
    });
    expect(forged.ok).toBe(false);
    expect(forged.status).toBe(401);

    // 2. Legitimate signed notification marks order PAID
    const secret =
      process.env.TELEBIRR_APP_SECRET ||
      process.env.AUTH_SECRET ||
      "ultra-bonda-demo-telebirr-secret";
    const payload = { merchant_order_id: merchantOrderId, trade_status: "SUCCESS" };
    const sign = signTelebirrPayload(payload, secret);

    const first = await applyTelebirrNotification({ payload, signature: sign });
    expect(first.ok).toBe(true);
    expect("paymentStatus" in first ? first.paymentStatus : undefined).toBe("PAID");

    // 3. Repeated notification is idempotent
    const second = await applyTelebirrNotification({ payload, signature: sign });
    expect(second.ok).toBe(true);
    expect((second as { idempotent?: boolean }).idempotent).toBe(true);

    const db = await readDb();
    const updated = db.orders.find((o) => o.id === order.id);
    expect(updated?.paymentStatus).toBe("PAID");
    expect(updated?.status).toBe("CONFIRMED");
  });
});
