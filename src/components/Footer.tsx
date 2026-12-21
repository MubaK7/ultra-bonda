"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { useApp } from "./AppProvider";
import { t } from "@/lib/i18n";

export function Footer() {
  const { locale } = useApp();
  const copy = t(locale);

  return (
    <footer className="border-t border-ink/10 bg-ink text-cream">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-2xl font-semibold tracking-tight text-cream">
              {copy.brand}
            </p>
            <p className="mt-2 max-w-md text-sm text-cream/70 leading-relaxed">
              {copy.sections.studioPromiseBody}
            </p>
            <p className="mt-4 text-xs uppercase tracking-[0.2em] text-cream/50">
              {copy.footer.deliveryNote}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-cream/60">
              {copy.nav.stores}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-cream/80">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-cream/60" />
                <span>Megenagna — Metebaber Building, 2nd floor</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-cream/60" />
                <span>Piassa — Shopping Center, 3rd floor</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 shrink-0 text-cream/60" />
                <span>+251 11 667 2401</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-cream/60">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
              <li><Link href="/shop" className="hover:text-white">{copy.nav.shop}</Link></li>
              <li><Link href="/stores" className="hover:text-white">{copy.nav.stores}</Link></li>
              <li><Link href="/orders" className="hover:text-white">{copy.nav.track}</Link></li>
              <li><Link href="/staff/login" className="hover:text-white">{copy.nav.staff}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-cream/10 pt-6 text-xs text-cream/50">
          <p>© {new Date().getFullYear()} Ultra Bonda · {copy.footer.city}. {copy.footer.rights}</p>
          <p>Telebirr & Cash on Delivery · English / አማርኛ</p>
        </div>
      </div>
    </footer>
  );
}
