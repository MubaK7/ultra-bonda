"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Box,
  Check,
  Copy,
  Heart,
  Image as ImageIcon,
  Info,
  MapPin,
  RotateCw,
  Share2,
  ShoppingBag,
} from "lucide-react";
import { BranchRecord, ProductWithRelations } from "@/lib/types";
import { formatEtbDisplay } from "@/lib/pricing";
import { AI_PREVIEW_LABEL, t } from "@/lib/i18n";
import { useApp } from "@/components/AppProvider";
import { Garment3DViewer } from "@/components/Garment3DViewer";

export function ProductDetailClient({
  product,
  branches,
}: {
  product: ProductWithRelations;
  branches: BranchRecord[];
}) {
  const { locale, addToCart, toggleWishlist, isWishlisted } = useApp();
  const copy = t(locale);

  const frontImg =
    product.assets.find((a) => a.type === "PROCESSED_IMAGE" && a.viewAngle === "FRONT")?.publicUrl ||
    product.assets.find((a) => a.viewAngle === "FRONT")?.publicUrl ||
    "/demo/brown-joggers-front.jpg";

  const backImg =
    product.assets.find((a) => a.type === "PROCESSED_IMAGE" && a.viewAngle === "BACK")?.publicUrl ||
    product.assets.find((a) => a.viewAngle === "BACK")?.publicUrl ||
    frontImg;

  const [activeTab, setActiveTab] = useState<"photos" | "3d" | "video">("photos");
  const [selectedPhoto, setSelectedPhoto] = useState<"front" | "back">("front");
  const [load3D, setLoad3D] = useState(false);

  const uniqueSizes = Array.from(new Set(product.variants.map((v) => v.size)));
  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()
  );

  const [selectedSize, setSelectedSize] = useState(uniqueSizes[0] || "M");
  const [selectedColor, setSelectedColor] = useState(uniqueColors[0]?.[0] || "");
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeVariant =
    product.variants.find((v) => v.size === selectedSize && v.color === selectedColor) ||
    product.variants.find((v) => v.size === selectedSize) ||
    product.variants[0];

  const name = locale === "am" ? product.nameAm : product.nameEn;
  const description = locale === "am" ? product.descriptionAm : product.descriptionEn;
  const saved = isWishlisted(product.id);

  const handleAddToCart = () => {
    if (!activeVariant) return;
    addToCart({
      variantId: activeVariant.id,
      productId: product.id,
      slug: product.slug,
      nameEn: product.nameEn,
      nameAm: product.nameAm,
      size: activeVariant.size,
      color: activeVariant.color,
      priceEtb: product.priceEtb,
      imageUrl: frontImg,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const shareUrl =
    typeof window !== "undefined" ? window.location.href : `https://ultrabonda.et/products/${product.slug}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: name, text: description, url: shareUrl });
        return;
      } catch {}
    }
    await handleCopyShare();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="text-xs text-ink-muted flex items-center gap-2">
        <Link href="/shop" className="hover:text-burgundy">{copy.nav.shop}</Link>
        <span>/</span>
        <span>{locale === "am" ? product.category.nameAm : product.category.nameEn}</span>
        <span>/</span>
        <span className="text-ink">{name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Honest Studio Photos + Lazy-Loaded 3D & 360° Preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("photos")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeTab === "photos"
                  ? "bg-burgundy text-cream"
                  : "bg-cream-soft border border-ink/15 text-ink hover:border-burgundy"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              {copy.product.photosTab}
            </button>

            {product.hasApproved3D && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab("3d")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                    activeTab === "3d"
                      ? "bg-burgundy text-cream"
                      : "bg-cream-soft border border-ink/15 text-ink hover:border-burgundy"
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  {copy.product.viewer3dTab}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("video")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                    activeTab === "video"
                      ? "bg-burgundy text-cream"
                      : "bg-cream-soft border border-ink/15 text-ink hover:border-burgundy"
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {copy.product.video360Tab}
                </button>
              </>
            )}
          </div>

          {activeTab === "photos" && (
            <div className="space-y-3">
              <div className="aspect-[4/5] w-full overflow-hidden rounded-2xl border border-ink/10 bg-[#EFE8DA]">
                <img
                  src={selectedPhoto === "front" ? frontImg : backImg}
                  alt={`${name} — ${selectedPhoto}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                <button
                  type="button"
                  onClick={() => setSelectedPhoto("front")}
                  className={`overflow-hidden rounded-xl border-2 aspect-[4/5] ${
                    selectedPhoto === "front" ? "border-burgundy" : "border-transparent opacity-70"
                  }`}
                >
                  <img src={frontImg} alt="Front view" className="h-full w-full object-cover" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPhoto("back")}
                  className={`overflow-hidden rounded-xl border-2 aspect-[4/5] ${
                    selectedPhoto === "back" ? "border-burgundy" : "border-transparent opacity-70"
                  }`}
                >
                  <img src={backImg} alt="Back view" className="h-full w-full object-cover" />
                </button>
              </div>
            </div>
          )}

          {activeTab === "3d" && (
            <>
              {!load3D ? (
                <div className="relative aspect-[4/5] sm:aspect-[5/4] w-full overflow-hidden rounded-2xl border border-ink/10 bg-gradient-to-b from-cream-soft to-cream-deep flex flex-col items-center justify-center p-6 text-center gap-4">
                  <img
                    src={frontImg}
                    alt={name}
                    className="h-44 w-36 object-cover rounded-xl shadow-md opacity-80"
                  />
                  <div className="space-y-2 max-w-sm">
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1 text-[11px] text-cream">
                      <Info className="w-3.5 h-3.5" />
                      {AI_PREVIEW_LABEL[locale]}
                    </p>
                    <p className="text-xs text-ink-muted">{copy.product.load3dHint}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoad3D(true)}
                    className="ub-btn-primary"
                  >
                    <Box className="w-4 h-4" />
                    {copy.product.load3dBtn}
                  </button>
                </div>
              ) : (
                <Garment3DViewer
                  frontImageUrl={frontImg}
                  backImageUrl={backImg}
                  productName={name}
                  locale={locale}
                  autoSpin={false}
                />
              )}
            </>
          )}

          {activeTab === "video" && (
            <Garment3DViewer
              frontImageUrl={frontImg}
              backImageUrl={backImg}
              productName={name}
              locale={locale}
              autoSpin={true}
            />
          )}
        </div>

        {/* Right: Product Info, Variant Selection, Stock, Sharing */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase tracking-[0.18em] text-burgundy font-medium">
                {locale === "am" ? product.category.nameAm : product.category.nameEn}
              </span>
              {product.isDemoData && (
                <span className="rounded-full bg-amber-900/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-950">
                  {copy.product.demoBadge}
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight">{name}</h1>
            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-2xl font-semibold text-ink">
                {formatEtbDisplay(product.priceEtb, locale)}
              </span>
              {product.compareAtEtb && (
                <span className="text-sm text-ink-muted line-through">
                  {formatEtbDisplay(product.compareAtEtb, locale)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-ink/80 leading-relaxed">{description}</p>

          {/* Color Selector */}
          {uniqueColors.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {copy.product.selectColor}: <span className="text-ink">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {uniqueColors.map(([col, hex]) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setSelectedColor(col)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      selectedColor === col
                        ? "border-burgundy bg-burgundy/5 text-burgundy"
                        : "border-ink/15 text-ink hover:border-ink/40"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-ink/20"
                      style={{ backgroundColor: hex }}
                    />
                    {col}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {copy.product.selectSize}
            </p>
            <div className="flex flex-wrap gap-2">
              {uniqueSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`h-11 min-w-[3.25rem] rounded-xl border text-sm font-medium transition ${
                    selectedSize === sz
                      ? "border-burgundy bg-burgundy text-cream"
                      : "border-ink/15 bg-cream-soft text-ink hover:border-burgundy"
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!activeVariant}
              className="ub-btn-primary flex-1 py-3.5"
            >
              {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              {added ? "Added to Bag" : copy.product.addToCart}
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="ub-btn-outline px-4"
              aria-label={copy.product.addToWishlist}
            >
              <Heart className={`w-5 h-5 ${saved ? "fill-burgundy text-burgundy" : ""}`} />
            </button>
          </div>

          {/* Branch Stock */}
          <div className="ub-card p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-burgundy" />
              {copy.product.branchStock} ({activeVariant?.size})
            </h3>
            <div className="space-y-2">
              {branches.map((br) => {
                const st = activeVariant?.stock.find((s) => s.branchId === br.id);
                const avail = st ? Math.max(0, st.quantity - st.reserved) : 0;
                return (
                  <div key={br.id} className="flex items-center justify-between text-sm">
                    <span className="text-ink/85">
                      {locale === "am" ? br.nameAm : br.nameEn}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        avail > 2
                          ? "bg-emerald-900/10 text-emerald-900"
                          : avail > 0
                          ? "bg-amber-900/10 text-amber-900"
                          : "bg-red-900/10 text-red-900"
                      }`}
                    >
                      {avail > 0 ? `${avail} ${copy.product.inStock}` : copy.product.outOfStock}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Honest Staff-Entered Specifications */}
          <div className="ub-card p-5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-wider text-ink-muted">
                {copy.product.fabricLabel}
              </span>
              <span className="text-ink">
                {product.fabric || "Pending staff entry"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase tracking-wider text-ink-muted">
                {copy.product.brandLabel}
              </span>
              <span className="text-ink">{product.brand || "Pending staff entry"}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold uppercase tracking-wider text-ink-muted">
                {copy.product.measurementsLabel}
              </span>
              <span className="text-ink text-right">{product.measurements || "Pending staff entry"}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold uppercase tracking-wider text-ink-muted">
                {copy.product.careLabel}
              </span>
              <span className="text-ink text-right">{product.careNotes || "Pending staff entry"}</span>
            </div>
          </div>

          {/* Social Sharing (Telegram, Facebook direct links; Instagram/TikTok share sheet/copy) */}
          <div className="space-y-2.5 pt-2 border-t border-ink/10">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5" />
              {copy.product.shareTitle}
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(name)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-ink/15 px-3.5 py-1.5 text-xs font-medium hover:border-burgundy hover:text-burgundy"
              >
                Telegram
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-ink/15 px-3.5 py-1.5 text-xs font-medium hover:border-burgundy hover:text-burgundy"
              >
                Facebook
              </a>
              <button
                type="button"
                onClick={handleNativeShare}
                className="rounded-full border border-ink/15 px-3.5 py-1.5 text-xs font-medium hover:border-burgundy hover:text-burgundy"
              >
                Instagram / TikTok
              </button>
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3.5 py-1.5 text-xs font-medium hover:border-burgundy hover:text-burgundy"
              >
                <Copy className="w-3 h-3" />
                {copied ? copy.product.copied : "Copy Link"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
