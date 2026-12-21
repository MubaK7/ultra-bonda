"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ProductWithRelations } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { useApp } from "@/components/AppProvider";
import { t } from "@/lib/i18n";

export default function WishlistPage() {
  const { locale, wishlist } = useApp();
  const copy = t(locale);
  const [products, setProducts] = useState<ProductWithRelations[]>([]);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .catch(() => {});
  }, []);

  const saved = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-ink/10 pb-5">
        <h1 className="font-display text-4xl text-ink">{copy.nav.wishlist}</h1>
      </div>

      {saved.length === 0 ? (
        <div className="ub-card p-12 text-center space-y-4">
          <p className="text-ink-muted">Your wishlist is empty.</p>
          <Link href="/shop" className="ub-btn-primary">
            {copy.hero.ctaPrimary}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
