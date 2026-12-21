"use client";

import React, { useEffect, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { BranchRecord, CategoryRecord, ProductWithRelations } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { useApp } from "@/components/AppProvider";
import { t } from "@/lib/i18n";

export default function ShopPage() {
  const { locale } = useApp();
  const copy = t(locale);

  const [products, setProducts] = useState<ProductWithRelations[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [branchId, setBranchId] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    if (size) params.set("size", size);
    if (color) params.set("color", color);
    if (branchId) params.set("branchId", branchId);
    if (maxPrice) params.set("maxPrice", maxPrice);

    setLoading(true);
    fetch(`/api/products?${params.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.products || []);
        setCategories(data.categories || []);
        setBranches(data.branches || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [q, category, size, color, branchId, maxPrice]);

  const resetFilters = () => {
    setQ("");
    setCategory("");
    setSize("");
    setColor("");
    setBranchId("");
    setMaxPrice("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ink/10 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-burgundy">Ultra Bonda</p>
          <h1 className="font-display text-4xl text-ink mt-1">{copy.shop.title}</h1>
        </div>
        <p className="text-sm text-ink-muted">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="ub-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Search & Filters
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={copy.shop.searchPlaceholder}
              className="ub-input pl-10"
            />
          </div>

          <select value={category} onChange={(e) => setCategory(e.target.value)} className="ub-input">
            <option value="">{copy.shop.allCategories}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {locale === "am" ? c.nameAm : c.nameEn}
              </option>
            ))}
          </select>

          <select value={size} onChange={(e) => setSize(e.target.value)} className="ub-input">
            <option value="">{copy.shop.allSizes}</option>
            {["S", "M", "L", "XL"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="ub-input">
            <option value="">{copy.shop.allBranches}</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {locale === "am" ? b.nameAm : b.nameEn}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            step="100"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={copy.shop.maxPrice}
            className="ub-input"
          />
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((n) => (
            <div key={n} className="aspect-[4/5] rounded-2xl bg-cream-deep animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="ub-card p-12 text-center space-y-4">
          <p className="text-ink-muted">{copy.shop.noResults}</p>
          <button type="button" onClick={resetFilters} className="ub-btn-outline text-xs py-2 px-5">
            {copy.shop.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
