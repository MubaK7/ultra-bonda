"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Banknote, AlertTriangle } from "lucide-react";
import { BranchRecord, DeliveryZoneRecord, PaymentMethod } from "@/lib/types";
import { calculateOrderTotals, formatEtbDisplay } from "@/lib/pricing";
import { useApp } from "@/components/AppProvider";
import { t } from "@/lib/i18n";

export default function CheckoutPage() {
  const router = useRouter();
  const { locale, cart, clearCart, demoMode } = useApp();
  const copy = t(locale);

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [zones, setZones] = useState<DeliveryZoneRecord[]>([]);

  const [branchId, setBranchId] = useState("br_megenagna");
  const [zoneId, setZoneId] = useState("dz_bole");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("+251");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("TELEBIRR");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => {
        setBranches(d.branches || []);
        setZones(d.deliveryZones || []);
        if (d.branches?.[0]) setBranchId(d.branches[0].id);
        if (d.deliveryZones?.[0]) setZoneId(d.deliveryZones[0].id);
      })
      .catch(() => {});
  }, []);

  const selectedZone = zones.find((z) => z.id === zoneId);
  const deliveryFee = selectedZone ? selectedZone.feeEtb : "150.00";
  const totals =
    cart.length > 0
      ? calculateOrderTotals(
          cart.map((c) => ({ unitPriceEtb: c.priceEtb, quantity: c.quantity })),
          deliveryFee
        )
      : { subtotalEtb: "0.00", deliveryFeeEtb: deliveryFee, totalEtb: deliveryFee };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          deliveryZoneId: zoneId,
          customerName,
          customerPhone,
          shippingAddress,
          paymentMethod,
          notes,
          items: cart.map((c) => ({ variantId: c.variantId, quantity: c.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order.");
        setSubmitting(false);
        return;
      }
      clearCart();
      if (data.telebirrCheckout?.checkoutUrl) {
        router.push(
          `/orders/${data.order.id}?token=${data.order.trackingToken}&telebirr_demo=1&merchant_order_id=${data.telebirrCheckout.merchantOrderId}`
        );
      } else {
        router.push(`/orders/${data.order.id}?token=${data.order.trackingToken}`);
      }
    } catch {
      setError("Network error while placing order.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-ink/10 pb-5">
        <h1 className="font-display text-4xl text-ink">{copy.checkout.title}</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="ub-card p-6 space-y-4">
            <h2 className="font-display text-xl text-ink">Customer & Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1.5">
                  {copy.checkout.customerName}
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Abebe Kebede"
                  className="ub-input"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1.5">
                  {copy.checkout.phone}
                </label>
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+251911234567"
                  className="ub-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1.5">
                  {copy.checkout.branch}
                </label>
                <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="ub-input">
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {locale === "am" ? b.nameAm : b.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1.5">
                  {copy.checkout.cityZone}
                </label>
                <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="ub-input">
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.city} — {locale === "am" ? z.areaAm : z.areaEn} ({formatEtbDisplay(z.feeEtb, locale)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink-muted block mb-1.5">
                {copy.checkout.address}
              </label>
              <input
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Building, street, floor, or nearby landmark"
                className="ub-input"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-ink-muted block mb-1.5">
                Notes (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Preferred call time or delivery note"
                className="ub-input"
              />
            </div>
          </div>

          <div className="ub-card p-6 space-y-4">
            <h2 className="font-display text-xl text-ink">{copy.checkout.paymentMethod}</h2>

            <label
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                paymentMethod === "TELEBIRR"
                  ? "border-burgundy bg-burgundy/5"
                  : "border-ink/15 hover:border-ink/30"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "TELEBIRR"}
                onChange={() => setPaymentMethod("TELEBIRR")}
                className="mt-1 accent-burgundy"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-medium text-sm text-ink">
                  <ShieldCheck className="w-4 h-4 text-burgundy" />
                  {copy.checkout.telebirr}
                </div>
                <p className="text-xs text-ink-muted">{copy.checkout.telebirrDesc}</p>
                {demoMode && (
                  <p className="inline-flex items-center gap-1 text-[11px] text-amber-900 font-medium">
                    <AlertTriangle className="w-3 h-3" />
                    DEMO MODE: Telebirr payment will be simulated.
                  </p>
                )}
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition ${
                paymentMethod === "CASH_ON_DELIVERY"
                  ? "border-burgundy bg-burgundy/5"
                  : "border-ink/15 hover:border-ink/30"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === "CASH_ON_DELIVERY"}
                onChange={() => setPaymentMethod("CASH_ON_DELIVERY")}
                className="mt-1 accent-burgundy"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-medium text-sm text-ink">
                  <Banknote className="w-4 h-4 text-burgundy" />
                  {copy.checkout.cod}
                </div>
                <p className="text-xs text-ink-muted">{copy.checkout.codDesc}</p>
              </div>
            </label>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="ub-card p-6 space-y-4 sticky top-28">
            <h2 className="font-display text-xl text-ink">Summary</h2>
            <div className="space-y-2 text-sm max-h-60 overflow-auto">
              {cart.map((item) => (
                <div key={item.variantId} className="flex justify-between gap-2">
                  <span className="text-ink/80 truncate">
                    {item.quantity}× {locale === "am" ? item.nameAm : item.nameEn} ({item.size})
                  </span>
                  <span className="font-medium shrink-0">
                    {formatEtbDisplay(item.priceEtb, locale)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-ink/10 pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-muted">{copy.checkout.subtotal}</span>
                <span>{formatEtbDisplay(totals.subtotalEtb, locale)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">{copy.checkout.deliveryFee}</span>
                <span>{formatEtbDisplay(totals.deliveryFeeEtb, locale)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-ink pt-2 border-t border-ink/10">
                <span>{copy.checkout.total}</span>
                <span className="text-burgundy">{formatEtbDisplay(totals.totalEtb, locale)}</span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-900/10 border border-red-900/20 px-4 py-3 text-xs text-red-900">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="ub-btn-primary w-full py-3.5"
            >
              {submitting ? "Placing Order..." : copy.checkout.placeOrder}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
