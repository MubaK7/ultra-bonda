"use client";

import React from "react";
import Link from "next/link";
import { Box, Heart } from "lucide-react";
import { ProductWithRelations } from "@/lib/types";
import { formatEtbDisplay } from "@/lib/pricing";
import { useApp } from "./AppProvider";
import { t } from "@/lib/i18n";

export function ProductCard({ product }: { product: ProductWithRelations }) {
  const { locale, toggleWishlist, isWishlisted } = useApp();
  const copy = t(locale);

  const frontImg =
    product.assets.find((a) => a.type === "PROCESSED_IMAGE" && a.viewAngle === "FRONT")?.publicUrl ||
    product.assets.find((a) => a.viewAngle === "FRONT")?.publicUrl ||
    "/demo/brown-joggers-front.jpg";

  const backImg =
    product.assets.find((a) => a.type === "PROCESSED_IMAGE" && a.viewAngle === "BACK")?.publicUrl ||
    product.assets.find((a) => a.viewAngle === "BACK")?.publicUrl ||
    frontImg;

  const saved = isWishlisted(product.id);
  const name = locale === "am" ? product.nameAm : product.nameEn;

  return (
    <div className="group flex flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[#EFE8DA] border border-ink/8">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={frontImg}
            alt={name}
            loading="lazy"
            className="h-full w-full object-cover object-center transition-opacity duration-500 group-hover:opacity-0"
          />
          <img
            src={backImg}
            alt={`${name} — back view`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isNewArrival && (
            <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cream">
              {copy.product.newBadge}
            </span>
          )}
          {product.hasApproved3D && (
            <span className="inline-flex items-center gap-1 rounded-full bg-burgundy/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cream">
              <Box className="w-3 h-3" />
              3D
            </span>
          )}
          {product.isDemoData && (
            <span className="rounded-full bg-amber-900/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cream">
              {copy.product.demoBadge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? copy.product.inWishlist : copy.product.addToWishlist}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 text-ink shadow-sm backdrop-blur transition-all hover:scale-105 hover:bg-cream"
        >
          <Heart className={`w-4 h-4 ${saved ? "fill-burgundy text-burgundy" : ""}`} />
        </button>
      </div>

      <div className="mt-3.5 flex flex-col gap-1 px-0.5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-ink-muted">
          {locale === "am" ? product.category.nameAm : product.category.nameEn}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="font-display text-lg leading-snug text-ink group-hover:text-burgundy transition-colors"
        >
          {name}
        </Link>
        <div className="flex items-baseline gap-2.5 mt-0.5">
          <span className="text-sm font-semibold text-ink">
            {formatEtbDisplay(product.priceEtb, locale)}
          </span>
          {product.compareAtEtb && (
            <span className="text-xs text-ink-muted line-through">
              {formatEtbDisplay(product.compareAtEtb, locale)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
