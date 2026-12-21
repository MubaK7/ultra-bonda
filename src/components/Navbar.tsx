"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Menu, X, Globe, Sparkles, AlertTriangle } from "lucide-react";
import { useApp } from "./AppProvider";
import { DEMO_MODE_BANNER, t } from "@/lib/i18n";

export function Navbar() {
  const { locale, setLocale, cartCount, wishlist, demoMode } = useApp();
  const [open, setOpen] = useState(false);
  const copy = t(locale);

  return (
    <header className="sticky top-0 z-40 w-full">
      {demoMode && (
        <div className="bg-burgundy text-cream text-[11px] sm:text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 tracking-wide">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-cream/90" />
          <span>{DEMO_MODE_BANNER[locale]}</span>
        </div>
      )}

      <div className="border-b border-ink/10 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="md:hidden rounded-full p-2 text-ink hover:bg-ink/5"
              aria-label="Toggle navigation menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href="/" className="flex flex-col leading-none group">
              <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-burgundy">
                {copy.brand}
              </span>
              <span className="text-[10px] uppercase tracking-[0.22em] text-ink-muted">
                Addis Ababa
              </span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink/80">
            <Link href="/" className="hover:text-burgundy transition-colors">
              {copy.nav.home}
            </Link>
            <Link href="/shop" className="hover:text-burgundy transition-colors">
              {copy.nav.shop}
            </Link>
            <Link href="/stores" className="hover:text-burgundy transition-colors">
              {copy.nav.stores}
            </Link>
            <Link href="/orders" className="hover:text-burgundy transition-colors">
              {copy.nav.track}
            </Link>
            <Link
              href="/staff/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/25 bg-burgundy/5 px-3 py-1 text-xs font-medium text-burgundy hover:bg-burgundy hover:text-cream transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {copy.nav.staff}
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "am" : "en")}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-2.5 py-1.5 text-xs font-medium text-ink hover:border-burgundy hover:text-burgundy transition-colors"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{locale === "en" ? "አማርኛ" : "EN"}</span>
            </button>

            <Link
              href="/wishlist"
              className="relative rounded-full p-2 text-ink hover:bg-ink/5 transition-colors"
              aria-label={copy.nav.wishlist}
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-burgundy text-[10px] font-semibold text-cream">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              className="relative rounded-full p-2 text-ink hover:bg-ink/5 transition-colors"
              aria-label={copy.nav.cart}
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-burgundy text-[10px] font-semibold text-cream">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {open && (
          <nav className="md:hidden border-t border-ink/10 bg-cream px-4 py-4 flex flex-col gap-3 text-sm font-medium">
            <Link href="/" onClick={() => setOpen(false)} className="py-1.5 hover:text-burgundy">
              {copy.nav.home}
            </Link>
            <Link href="/shop" onClick={() => setOpen(false)} className="py-1.5 hover:text-burgundy">
              {copy.nav.shop}
            </Link>
            <Link href="/stores" onClick={() => setOpen(false)} className="py-1.5 hover:text-burgundy">
              {copy.nav.stores}
            </Link>
            <Link href="/orders" onClick={() => setOpen(false)} className="py-1.5 hover:text-burgundy">
              {copy.nav.track}
            </Link>
            <Link
              href="/staff/login"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-2 py-1.5 text-burgundy font-semibold"
            >
              <Sparkles className="w-4 h-4" />
              {copy.nav.staff}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
