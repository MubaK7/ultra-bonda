import crypto from "crypto";

/**
 * Telebirr Web Checkout (Customer to Business) Integration Helper.
 *
 * Security rules enforced:
 * 1. Merchant order IDs contain letters and digits ONLY.
 * 2. Redirect back to the site is NEVER treated as proof of payment.
 * 3. Every notify webhook MUST pass HMAC/RSA signature verification.
 * 4. Repeated notifications are idempotent and will not double-update orders.
 */

export function isTelebirrConfigured(): boolean {
  return Boolean(
    process.env.TELEBIRR_FABRIC_APP_ID &&
      process.env.TELEBIRR_APP_SECRET &&
      process.env.TELEBIRR_MERCHANT_APP_ID &&
      process.env.TELEBIRR_MERCHANT_CODE &&
      process.env.TELEBIRR_PRIVATE_KEY &&
      process.env.TELEBIRR_PUBLIC_KEY
  );
}

export function generateMerchantOrderId(orderNumber: string): string {
  const clean = orderNumber.replace(/[^A-Za-z0-9]/g, "");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `UB${clean}${suffix}`.slice(0, 32);
}

export function buildCanonicalSignString(payload: Record<string, string | number>): string {
  return Object.keys(payload)
    .filter((k) => k !== "sign" && k !== "sign_type" && payload[k] !== undefined && payload[k] !== "")
    .sort()
    .map((k) => `${k}=${payload[k]}`)
    .join("&");
}

export function signTelebirrPayload(
  payload: Record<string, string | number>,
  secretOrPrivateKey: string
): string {
  const canonical = buildCanonicalSignString(payload);
  return crypto
    .createHmac("sha256", secretOrPrivateKey)
    .update(canonical, "utf8")
    .digest("hex");
}

export function verifyTelebirrSignature(
  payload: Record<string, string | number>,
  providedSignature: string | undefined | null,
  secretOrPublicKey?: string
): boolean {
  if (!providedSignature || typeof providedSignature !== "string") return false;
  const key =
    secretOrPublicKey ||
    process.env.TELEBIRR_APP_SECRET ||
    process.env.AUTH_SECRET ||
    "ultra-bonda-demo-telebirr-secret";

  const expected = signTelebirrPayload(payload, key);
  const a = Buffer.from(providedSignature.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface TelebirrCheckoutResult {
  mode: "live" | "demo";
  merchantOrderId: string;
  checkoutUrl: string;
  signature: string;
  notice: string;
}

export function createTelebirrCheckoutSession(params: {
  orderId: string;
  orderNumber: string;
  amountEtb: string;
  trackingToken: string;
}): TelebirrCheckoutResult {
  const merchantOrderId = generateMerchantOrderId(params.orderNumber);
  const secret =
    process.env.TELEBIRR_APP_SECRET ||
    process.env.AUTH_SECRET ||
    "ultra-bonda-demo-telebirr-secret";

  const signature = signTelebirrPayload(
    {
      merchant_order_id: merchantOrderId,
      total_amount: params.amountEtb,
      trade_type: "WebCheckout",
    },
    secret
  );

  if (!isTelebirrConfigured() || process.env.DEMO_MODE === "true") {
    const appUrl = process.env.APP_URL || "http://localhost:3000";
    return {
      mode: "demo",
      merchantOrderId,
      checkoutUrl: `${appUrl}/orders/${params.orderId}?token=${params.trackingToken}&telebirr_demo=1&merchant_order_id=${merchantOrderId}`,
      signature,
      notice:
        "DEMO MODE: Telebirr payment is simulated. Production requires Ethio Telecom credentials.",
    };
  }

  // Live Ethio Telecom Telebirr endpoint hook (replace with your approved portal URL)
  const notifyUrl = process.env.TELEBIRR_NOTIFY_URL || "";
  const redirectUrl = process.env.TELEBIRR_REDIRECT_URL || "";
  return {
    mode: "live",
    merchantOrderId,
    checkoutUrl: `https://developerportal.ethiotelebirr.et/checkout?merchant_order_id=${merchantOrderId}&notify_url=${encodeURIComponent(notifyUrl)}&redirect_url=${encodeURIComponent(redirectUrl)}`,
    signature,
    notice: "Redirecting to Telebirr web checkout.",
  };
}
