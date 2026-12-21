import { NextRequest, NextResponse } from "next/server";
import { applyTelebirrNotification } from "@/lib/demo-store";
import { signTelebirrPayload } from "@/lib/telebirr";
import { isDemoMode } from "@/lib/ai/adapters";

/**
 * DEMO MODE ONLY endpoint to simulate Ethio Telecom Telebirr webhook confirmation.
 * Uses the exact same signature generation + verification path as production.
 */
export async function POST(req: NextRequest) {
  if (!isDemoMode()) {
    return NextResponse.json(
      { error: "Demo confirmation is disabled when live credentials are active." },
      { status: 403 }
    );
  }

  try {
    const { merchantOrderId, status } = (await req.json()) as {
      merchantOrderId: string;
      status: "SUCCESS" | "FAILED";
    };
    const secret =
      process.env.TELEBIRR_APP_SECRET ||
      process.env.AUTH_SECRET ||
      "ultra-bonda-demo-telebirr-secret";

    const payload = {
      merchant_order_id: merchantOrderId,
      trade_status: status || "SUCCESS",
      demo_simulated: "true",
    };
    const sign = signTelebirrPayload(payload, secret);

    const result = await applyTelebirrNotification({ payload, signature: sign });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Simulation failed" },
      { status: 400 }
    );
  }
}
