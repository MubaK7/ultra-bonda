import { describe, it, expect } from "vitest";
import { calculateOrderTotals, formatEtbDisplay, parseEtbToSantim } from "@/lib/pricing";
import { evaluateAngleCoverage } from "@/lib/ai/adapters";
import { canRetryJob, canTransitionJobStatus, getRetryBackoffMs } from "@/lib/ai/pipeline";
import {
  generateMerchantOrderId,
  signTelebirrPayload,
  verifyTelebirrSignature,
} from "@/lib/telebirr";
import {
  extractExplicitPriceEtb,
  extractTelegramMetadata,
} from "@/lib/telegram";

describe("Exact decimal ETB pricing", () => {
  it("computes totals accurately without floating-point errors", () => {
    const totals = calculateOrderTotals(
      [
        { unitPriceEtb: "3450.10", quantity: 2 },
        { unitPriceEtb: "2850.20", quantity: 1 },
      ],
      "150.00"
    );
    expect(totals.subtotalEtb).toBe("9750.40");
    expect(totals.deliveryFeeEtb).toBe("150.00");
    expect(totals.totalEtb).toBe("9900.40");
  });

  it("formats ETB display in English and Amharic", () => {
    expect(formatEtbDisplay("3450.00", "en")).toBe("ETB 3,450");
    expect(formatEtbDisplay("3450.00", "am")).toBe("3,450 ብር");
    expect(parseEtbToSantim("10.25")).toBe(BigInt(1025));
  });

  it("rejects invalid negative or malformed quantities/amounts", () => {
    expect(() => parseEtbToSantim("-5.00")).toThrow();
    expect(() => calculateOrderTotals([{ unitPriceEtb: "100.00", quantity: 0 }], "0.00")).toThrow();
  });
});

describe("AI 3D Studio angle coverage rules", () => {
  it("blocks 3D reconstruction on a front-only upload and requests back angle", () => {
    const res = evaluateAngleCoverage(["FRONT"]);
    expect(res.sufficientFor3D).toBe(false);
    expect(res.missingAngles).toContain("BACK");
  });

  it("allows 3D reconstruction when both front and back angles are uploaded", () => {
    const res = evaluateAngleCoverage(["FRONT", "BACK"]);
    expect(res.sufficientFor3D).toBe(true);
    expect(res.missingAngles).toHaveLength(0);
    expect(res.recommendedAngles).toEqual(["SIDE", "DETAIL"]);
  });

  it("reports full coverage when front, back, side, and detail are present", () => {
    const res = evaluateAngleCoverage(["FRONT", "BACK", "SIDE", "DETAIL"]);
    expect(res.sufficientFor3D).toBe(true);
    expect(res.recommendedAngles).toHaveLength(0);
  });
});

describe("AI job state transitions & retries", () => {
  it("prevents repeating already-succeeded paid steps", () => {
    expect(canTransitionJobStatus("SUCCEEDED", "PROCESSING")).toBe(false);
    expect(canTransitionJobStatus("SUCCEEDED", "QUEUED")).toBe(false);
  });

  it("allows valid transitions and retries up to maxAttempts", () => {
    expect(canTransitionJobStatus("QUEUED", "PROCESSING")).toBe(true);
    expect(canTransitionJobStatus("PROCESSING", "FAILED")).toBe(true);
    expect(canTransitionJobStatus("FAILED", "QUEUED")).toBe(true);
    expect(canRetryJob({ status: "FAILED", attempts: 1, maxAttempts: 3 })).toBe(true);
    expect(canRetryJob({ status: "FAILED", attempts: 3, maxAttempts: 3 })).toBe(false);
    expect(getRetryBackoffMs(2)).toBeGreaterThan(getRetryBackoffMs(1));
  });
});

describe("Telebirr payment signatures & merchant order IDs", () => {
  it("generates alphanumeric-only merchant order IDs", () => {
    const id = generateMerchantOrderId("UB-2026-0001");
    expect(/^[A-Za-z0-9]+$/.test(id)).toBe(true);
  });

  it("accepts valid signatures and rejects forged or tampered payloads", () => {
    const secret = "test-telebirr-secret";
    const payload = {
      merchant_order_id: "UB20260001ABC",
      trade_status: "SUCCESS",
    };
    const sign = signTelebirrPayload(payload, secret);

    expect(verifyTelebirrSignature(payload, sign, secret)).toBe(true);
    expect(verifyTelebirrSignature(payload, "deadbeef", secret)).toBe(false);
    expect(
      verifyTelebirrSignature(
        { ...payload, trade_status: "FAILED" },
        sign,
        secret
      )
    ).toBe(false);
  });
});

describe("Telegram @Ultrabondaa caption parser", () => {
  it("parses price, size, branch location, and sold-out markers accurately", () => {
    const caption =
      "Size&nbsp; :&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; XL\nprice :&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 1500\nLocation:  መገናኛ\nInbox :&nbsp;&nbsp; @Nagayta";
    expect(extractExplicitPriceEtb(caption)).toBe("1500.00");
    const meta = extractTelegramMetadata(caption);
    expect(meta.priceEtb).toBe("1500.00");
    expect(meta.sizes).toEqual(["XL"]);
    expect(meta.branchId).toBe("br_megenagna");
    expect(meta.soldOut).toBe(false);
  });

  it("detects sold-out Ethiopian Amharic/English marker and birr suffix", () => {
    const caption = "Tailored Linen Shirt\nPrice 2,850 Birr\nLocation: Piassa\n❌Soldout/ተሽጧል";
    const meta = extractTelegramMetadata(caption);
    expect(meta.title).toBe("Tailored Linen Shirt");
    expect(meta.priceEtb).toBe("2850.00");
    expect(meta.branchId).toBe("br_piassa");
    expect(meta.soldOut).toBe(true);
  });
});
