/**
 * Exact decimal money arithmetic using integer minor units (santim = 1/100 ETB).
 * Never uses floating-point arithmetic for prices, totals, or fees.
 */

export function parseEtbToSantim(amount: string | number): bigint {
  const str = String(amount).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) {
    throw new Error(`Invalid ETB decimal amount: "${str}"`);
  }
  const [whole, frac = ""] = str.split(".");
  const paddedFrac = frac.padEnd(2, "0").slice(0, 2);
  return BigInt(whole) * BigInt(100) + BigInt(paddedFrac);
}

export function formatSantimToEtb(santim: bigint): string {
  const negative = santim < BigInt(0);
  const abs = negative ? -santim : santim;
  const whole = abs / BigInt(100);
  const frac = (abs % BigInt(100)).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${whole}.${frac}`;
}

export function formatEtbDisplay(amount: string | number, locale: "en" | "am" = "en"): string {
  const santim = parseEtbToSantim(amount);
  const whole = santim / BigInt(100);
  const frac = Number(santim % BigInt(100));
  const formattedWhole = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const suffix = frac > 0 ? `.${frac.toString().padStart(2, "0")}` : "";
  return locale === "am" ? `${formattedWhole}${suffix} ብር` : `ETB ${formattedWhole}${suffix}`;
}

export interface PricedLineInput {
  unitPriceEtb: string;
  quantity: number;
}

export function calculateOrderTotals(
  items: PricedLineInput[],
  deliveryFeeEtb: string
): { subtotalEtb: string; deliveryFeeEtb: string; totalEtb: string } {
  let subtotalSantim = BigInt(0);
  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`Invalid line quantity: ${item.quantity}`);
    }
    subtotalSantim += parseEtbToSantim(item.unitPriceEtb) * BigInt(item.quantity);
  }
  const feeSantim = parseEtbToSantim(deliveryFeeEtb);
  const totalSantim = subtotalSantim + feeSantim;

  return {
    subtotalEtb: formatSantimToEtb(subtotalSantim),
    deliveryFeeEtb: formatSantimToEtb(feeSantim),
    totalEtb: formatSantimToEtb(totalSantim),
  };
}
