"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Box, MapPin, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { BranchRecord, ProductWithRelations } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { useApp } from "./AppProvider";
import { t } from "@/lib/i18n";

export function HomeClient({
  products,
  branches,
}: {
  products: ProductWithRelations[];
  branches: BranchRecord[];
}) {
  const { locale } = useApp();
  const copy = t(locale);

  return (
    <div className="space-y-20 pb-20">
      {/* Animated Luxury Hero Section */}
      <section className="relative overflow-hidden bg-ink text-cream min-h-[72vh] flex items-center">
        <motion.img
          src="/demo/hero-editorial.jpg"
          alt="Ultra Bonda Addis Ababa Boutique Collection"
          initial={{ scale: 1.06, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 0.85 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111111]/90 via-[#111111]/60 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-xl space-y-6"
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-cream/25 bg-cream/10 px-4 py-1.5 text-[11px] uppercase tracking-[0.22em] text-cream backdrop-blur">
              <Sparkles className="w-3.5 h-3.5" />
              {copy.hero.eyebrow}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.08] tracking-tight text-cream">
              {copy.hero.title}
            </h1>
            <p className="text-base sm:text-lg text-cream/80 leading-relaxed max-w-lg">
              {copy.hero.subtitle}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/shop" className="ub-btn-primary px-7 py-3.5 text-sm">
                {copy.hero.ctaPrimary}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/stores"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-cream/40 bg-transparent px-7 py-3.5 text-sm font-medium text-cream transition hover:bg-cream hover:text-ink"
              >
                {copy.hero.ctaSecondary}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: Box,
              title: locale === "am" ? "በይነተገናኝ 3D ቅድመ እይታ" : "Interactive 3D Previews",
              desc:
                locale === "am"
                  ? "ለሞባይል ዳታ ቆጣቢ ሆኖ ሲነኩ ብቻ የሚጫን፣ በግልጽ የተለየ።"
                  : "Loaded on demand for fast 4G browsing and clearly labeled alongside original studio photos.",
            },
            {
              icon: Truck,
              title: locale === "am" ? "በመላው ኢትዮጵያ ማድረሻ" : "Addis & Nationwide Delivery",
              desc:
                locale === "am"
                  ? "አዲስ አበባ በተመሳሳይ ቀን፣ እንዲሁም አዳማ፣ ሀዋሳ፣ ባህር ዳር እና ድሬዳዋ።"
                  : "Same-day courier across Addis Ababa plus tracked shipping to major Ethiopian cities.",
            },
            {
              icon: ShieldCheck,
              title: locale === "am" ? "ቴሌብር እና በእጅ ክፍያ" : "Telebirr & Cash on Delivery",
              desc:
                locale === "am"
                  ? "በአገልጋይ የተረጋገጠ የቴሌብር ክፍያ ወይም ሲደርስ በጥሬ ገንዘብ።"
                  : "Server-verified Telebirr web checkout or phone-confirmed cash on delivery.",
            },
          ].map((item, idx) => (
            <div key={idx} className="ub-card p-6 flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-burgundy/10 text-burgundy">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg text-ink">{item.title}</h3>
                <p className="mt-1 text-sm text-ink-muted leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ink/10 pb-5">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl text-ink">
              {copy.sections.newArrivals}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{copy.sections.newArrivalsSub}</p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-burgundy hover:underline"
          >
            {copy.product.viewAll}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* AI 3D Fashion Studio Promise Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-burgundy text-cream p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-[11px] uppercase tracking-[0.22em] text-cream/75">
              AI 3D Fashion Studio
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium">
              {copy.sections.studioPromiseTitle}
            </h2>
            <p className="text-cream/85 leading-relaxed max-w-2xl">
              {copy.sections.studioPromiseBody}
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <Link
              href="/staff/login"
              className="inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3.5 text-sm font-semibold text-burgundy transition hover:bg-cream-deep"
            >
              <Sparkles className="w-4 h-4" />
              Open Studio Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Addis Ababa Boutiques */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-xl mx-auto">
          <h2 className="font-display text-3xl sm:text-4xl text-ink">
            {copy.sections.branchesTitle}
          </h2>
          <p className="mt-2 text-sm text-ink-muted">{copy.sections.branchesSub}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {branches.map((branch) => (
            <div key={branch.id} className="ub-card p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-burgundy">
                  <MapPin className="w-5 h-5" />
                  <h3 className="font-display text-2xl text-ink">
                    {locale === "am" ? branch.nameAm : branch.nameEn}
                  </h3>
                </div>
                <p className="text-sm text-ink/85 font-medium">
                  {locale === "am" ? branch.addressAm : branch.addressEn}
                </p>
                <p className="text-xs text-ink-muted">
                  {copy.branches.hours}: {locale === "am" ? branch.hoursAm : branch.hoursEn}
                </p>
                <p className="text-xs text-ink-muted">
                  {copy.branches.phone}: {branch.phone}
                </p>
              </div>
              <div>
                {branch.verified && branch.latitude !== null && branch.longitude !== null ? (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${branch.latitude},${branch.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="ub-btn-outline text-xs py-2.5 px-5"
                  >
                    {copy.branches.directions}
                  </a>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-ink/15 bg-cream px-3.5 py-1.5 text-[11px] text-ink-muted">
                    {copy.branches.pendingVerification}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
