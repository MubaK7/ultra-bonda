"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { calculateOrderTotals, formatEtbDisplay } from "@/lib/pricing";
import { t } from "@/lib/i18n";

export default function CartPage() {
  const { locale, cart, updateCartQty, removeFromCart } = useApp();
  const copy = t(locale);

  const totals =
    cart.length > 0
      ? calculateOrderTotals(
          cart.map((c) => ({ unitPriceEtb: c.priceEtb, quantity: c.quantity })),
          "0.00"
        )
      : { subtotalEtb: "0.00", deliveryFeeEtb: "0.00", totalEtb: "0.00" };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-ink/10 pb-5">
        <h1 className="font-display text-4xl text-ink">{copy.nav.cart}</h1>
      </div>

      {cart.length === 0 ? (
        <div className="ub-card p-12 text-center space-y-4">
          <p className="text-ink-muted">Your shopping bag is currently empty.</p>
          <Link href="/shop" className="ub-btn-primary">
            {copy.hero.ctaPrimary}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => (
              <div key={item.variantId} className="ub-card p-4 flex gap-4 items-center">
                <img
                  src={item.imageUrl}
                  alt={item.nameEn}
                  className="h-24 w-20 rounded-xl object-cover bg-[#EFE8DA] shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <Link
                    href={`/products/${item.slug}`}
                    className="font-display text-lg text-ink hover:text-burgundy block truncate"
                  >
                    {locale === "am" ? item.nameAm : item.nameEn}
                  </Link>
                  <p className="text-xs text-ink-muted">
                    {item.color} · Size {item.size}
                  </p>
                  <p className="text-sm font-semibold text-ink">
                    {formatEtbDisplay(item.priceEtb, locale)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                    className="rounded-full border border-ink/15 p-1.5 hover:border-burgundy"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                    className="rounded-full border border-ink/15 p-1.5 hover:border-burgundy"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.variantId)}
                  className="p-2 text-ink-muted hover:text-red-700"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="ub-card p-6 space-y-4 sticky top-28">
              <h2 className="font-display text-xl text-ink">Order Summary</h2>
              <div className="flex justify-between text-sm">
                <span className="text-ink-muted">{copy.checkout.subtotal}</span>
                <span className="font-semibold">{formatEtbDisplay(totals.subtotalEtb, locale)}</span>
              </div>
              <p className="text-xs text-ink-muted">
                Delivery fee calculated by Addis Ababa zone or Ethiopian city at checkout.
              </p>
              <Link href="/checkout" className="ub-btn-primary w-full py-3.5">
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
