"use client";

import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Package, ShieldAlert, Truck } from "lucide-react";
import { BranchRecord, OrderRecord } from "@/lib/types";
import { formatEtbDisplay } from "@/lib/pricing";
import { useApp } from "@/components/AppProvider";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const isTelebirrDemo = searchParams.get("telebirr_demo") === "1";
  const { locale } = useApp();

  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [branch, setBranch] = useState<BranchRecord | null>(null);
  const [error, setError] = useState("");
  const [simLoading, setSimLoading] = useState(false);

  const loadOrder = () => {
    fetch(`/api/orders/${params.id}?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          setError(d.error || "Could not load order.");
          return;
        }
        setOrder(d.order);
        setBranch(d.branch);
      })
      .catch(() => setError("Network error."));
  };

  useEffect(() => {
    if (params.id && token) loadOrder();
  }, [params.id, token]);

  const simulateTelebirr = async (status: "SUCCESS" | "FAILED") => {
    if (!order?.payment?.merchantOrderId) return;
    setSimLoading(true);
    await fetch("/api/payments/telebirr/demo-confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        merchantOrderId: order.payment.merchantOrderId,
        status,
      }),
    });
    loadOrder();
    setSimLoading(false);
  };

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="ub-card p-8 text-red-900 text-sm">{error}</div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center text-ink-muted text-sm">
        Loading order status...
      </div>
    );
  }

  const steps = ["PENDING", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"];
  const activeIdx = Math.max(0, steps.indexOf(order.status));

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <div className="ub-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-ink/10 pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-burgundy">Order Confirmed</p>
            <h1 className="font-display text-3xl text-ink">#{order.orderNumber}</h1>
            <p className="text-xs text-ink-muted mt-1">
              Tracking token: <code className="bg-ink/5 px-1.5 py-0.5 rounded">{order.trackingToken}</code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-burgundy/10 px-3 py-1 text-xs font-semibold text-burgundy">
              {order.status.replaceAll("_", " ")}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                order.paymentStatus === "PAID"
                  ? "bg-emerald-900/10 text-emerald-900"
                  : "bg-amber-900/10 text-amber-900"
              }`}
            >
              Payment: {order.paymentStatus}
            </span>
          </div>
        </div>

        {/* Simulated Telebirr Panel (DEMO MODE ONLY) */}
        {(isTelebirrDemo || order.paymentMethod === "TELEBIRR") && order.paymentStatus === "PENDING" && (
          <div className="rounded-2xl border border-amber-700/30 bg-amber-50 p-5 space-y-3">
            <div className="flex items-start gap-2.5 text-amber-950">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">DEMO MODE — Simulated Telebirr Checkout</p>
                <p className="text-xs text-amber-900/80">
                  Redirects are never treated as proof of payment. Click below to dispatch a
                  signed server webhook to <code>/api/payments/telebirr/notify</code>.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                disabled={simLoading}
                onClick={() => simulateTelebirr("SUCCESS")}
                className="ub-btn-primary text-xs py-2.5 px-5"
              >
                Simulate Successful Payment
              </button>
              <button
                type="button"
                disabled={simLoading}
                onClick={() => simulateTelebirr("FAILED")}
                className="ub-btn-outline text-xs py-2.5 px-5"
              >
                Simulate Failed Payment (Release Stock)
              </button>
            </div>
          </div>
        )}

        {/* Delivery Timeline */}
        <div className="grid grid-cols-5 gap-2 text-center pt-2">
          {[
            { label: "Pending", icon: Clock },
            { label: "Confirmed", icon: CheckCircle2 },
            { label: "Packed", icon: Package },
            { label: "Out", icon: Truck },
            { label: "Delivered", icon: CheckCircle2 },
          ].map((st, idx) => {
            const done = idx <= activeIdx && order.status !== "CANCELLED";
            return (
              <div key={st.label} className="flex flex-col items-center gap-1.5">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                    done
                      ? "bg-burgundy border-burgundy text-cream"
                      : "bg-cream border-ink/15 text-ink-muted"
                  }`}
                >
                  <st.icon className="w-4 h-4" />
                </div>
                <span className={`text-[11px] ${done ? "font-semibold text-ink" : "text-ink-muted"}`}>
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Items & Totals */}
        <div className="border-t border-ink/10 pt-5 space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>
                {item.quantity}× {locale === "am" ? item.productNameAm : item.productNameEn} ({item.size})
              </span>
              <span className="font-medium">{formatEtbDisplay(item.unitPriceEtb, locale)}</span>
            </div>
          ))}
          <div className="border-t border-ink/10 pt-3 flex justify-between text-base font-semibold">
            <span>Total</span>
            <span className="text-burgundy">{formatEtbDisplay(order.totalEtb, locale)}</span>
          </div>
          {branch && (
            <p className="text-xs text-ink-muted">
              Fulfilling branch: {branch.nameEn} · {order.shippingAddress}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
