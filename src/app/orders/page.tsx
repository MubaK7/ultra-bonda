"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export default function OrdersLookupPage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [token, setToken] = useState("");

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !token.trim()) return;
    router.push(`/orders/${encodeURIComponent(orderNumber.trim())}?token=${encodeURIComponent(token.trim())}`);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6 space-y-6">
      <div className="text-center space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-burgundy">Order Tracking</p>
        <h1 className="font-display text-4xl text-ink">Track Your Order</h1>
        <p className="text-sm text-ink-muted">
          Enter your order number and private tracking token received at checkout.
        </p>
      </div>

      <form onSubmit={handleTrack} className="ub-card p-6 space-y-4">
        <div>
          <label className="text-xs font-medium text-ink-muted block mb-1.5">Order Number</label>
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. UB26120001"
            className="ub-input"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-ink-muted block mb-1.5">Tracking Token</label>
          <input
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="e.g. trk_demo_alpha01"
            className="ub-input"
          />
        </div>
        <button type="submit" className="ub-btn-primary w-full">
          <Search className="w-4 h-4" />
          Track Order
        </button>
      </form>
    </div>
  );
}
