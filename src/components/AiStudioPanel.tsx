"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import { CategoryRecord, ProductWithRelations, ViewAngle } from "@/lib/types";
import { STEP_LABELS } from "@/lib/ai/pipeline";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { Garment3DViewer } from "./Garment3DViewer";

export function AiStudioPanel({
  categories,
  onPublished,
}: {
  categories: CategoryRecord[];
  onPublished: () => void;
}) {
  const [draftProduct, setDraftProduct] = useState<ProductWithRelations | null>(null);
  const [viewAngle, setViewAngle] = useState<ViewAngle>("FRONT");
  const [garmentHint, setGarmentHint] = useState("");
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [syncingTg, setSyncingTg] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "warn" | "err"; text: string } | null>(null);

  // Editable review form
  const [nameEn, setNameEn] = useState("");
  const [nameAm, setNameAm] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descAm, setDescAm] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "cat_bottoms");
  const [priceEtb, setPriceEtb] = useState("2950.00");
  const [fabric, setFabric] = useState("");
  const [brand, setBrand] = useState("");
  const [measurements, setMeasurements] = useState("");
  const [careNotes, setCareNotes] = useState("");
  const [colorName, setColorName] = useState("Studio Color");
  const [colorHex, setColorHex] = useState("#6B0F2B");
  const [approve3D, setApprove3D] = useState(true);
  const [featured, setFeatured] = useState(false);

  const syncFormFromProduct = (p: ProductWithRelations) => {
    setDraftProduct(p);
    setNameEn(p.nameEn === "New Studio Draft" ? "" : p.nameEn);
    setNameAm(p.nameAm);
    setDescEn(p.descriptionEn);
    setDescAm(p.descriptionAm);
    setCategoryId(p.categoryId || categories[0]?.id || "cat_bottoms");
    if (Number(p.priceEtb) > 0) setPriceEtb(p.priceEtb);
  };

  const handleUploadFile = async (file: File) => {
    setUploading(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("viewAngle", viewAngle);
      if (draftProduct) fd.append("productId", draftProduct.id);
      if (garmentHint.trim()) fd.append("garmentHint", garmentHint.trim());

      const res = await fetch("/api/studio/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Upload failed" });
        return;
      }
      syncFormFromProduct(data.product);
      setMessage({
        type: "ok",
        text: `Uploaded ${viewAngle} photo. Upload both FRONT and BACK for honest 3D reconstruction.`,
      });
    } catch {
      setMessage({ type: "err", text: "Network error during upload." });
    } finally {
      setUploading(false);
    }
  };

  const handleProcess = async () => {
    if (!draftProduct) return;
    setProcessing(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/studio/products/${draftProduct.id}/process`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Processing failed." });
        return;
      }
      syncFormFromProduct(data.product);
      if (data.coverage && !data.coverage.sufficientFor3D) {
        setApprove3D(false);
        setMessage({ type: "warn", text: data.coverage.messageEn });
      } else {
        setApprove3D(true);
        setMessage({
          type: "ok",
          text: "AI pipeline finished! Review before/after, 3D preview, and drafted details before publishing.",
        });
      }
    } catch {
      setMessage({ type: "err", text: "Network error while running AI pipeline." });
    } finally {
      setProcessing(false);
    }
  };

  const handleRetryJob = async (jobId: string) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/studio/jobs/${jobId}/retry`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.product) {
        syncFormFromProduct(data.product);
        setMessage({
          type: data.coverage?.sufficientFor3D ? "ok" : "warn",
          text: data.coverage?.messageEn || "Step retried.",
        });
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleTelegramSync = async () => {
    setSyncingTg(true);
    setMessage(null);
    try {
      const res = await fetch("/api/studio/telegram-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "Ultrabondaa", limit: 50 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Telegram sync failed." });
        return;
      }
      setMessage({
        type: "ok",
        text: `Synced @${data.channel}: downloaded ${data.photosDownloaded} new photos, created ${data.createdProducts} products (${data.skippedDuplicates} already synced). Auto-sync checks @${data.channel} automatically whenever the storefront loads.`,
      });
      onPublished();
    } catch {
      setMessage({ type: "err", text: "Network error during Telegram sync." });
    } finally {
      setSyncingTg(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftProduct) return;
    setPublishing(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/studio/products/${draftProduct.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameEn: nameEn || "Studio Garment",
          nameAm: nameAm || nameEn || "የስቱዲዮ ልብስ",
          descriptionEn: descEn,
          descriptionAm: descAm,
          categoryId,
          priceEtb,
          fabric: fabric || null,
          brand: brand || null,
          measurements: measurements || null,
          careNotes: careNotes || null,
          approve3D,
          featured,
          colorName,
          colorHex,
          sizes: ["S", "M", "L", "XL"],
          initialStockPerBranch: 3,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Publish failed." });
        return;
      }
      setMessage({
        type: "ok",
        text: `Published "${data.product.nameEn}" to the live storefront!`,
      });
      setDraftProduct(null);
      setGarmentHint("");
      onPublished();
    } catch {
      setMessage({ type: "err", text: "Network error while publishing." });
    } finally {
      setPublishing(false);
    }
  };

  const frontAsset =
    draftProduct?.assets.find((a) => a.type === "ORIGINAL_IMAGE" && a.viewAngle === "FRONT") ||
    draftProduct?.assets.find((a) => a.type === "ORIGINAL_IMAGE");
  const backAsset = draftProduct?.assets.find(
    (a) => a.type === "ORIGINAL_IMAGE" && a.viewAngle === "BACK"
  );
  const cleanedFront =
    draftProduct?.assets.find((a) => a.type === "PROCESSED_IMAGE" && a.viewAngle === "FRONT") ||
    frontAsset;
  const has3DAsset = draftProduct?.assets.some((a) => a.type === "MODEL_3D_GLB");

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`rounded-xl px-4 py-3 text-sm flex items-start gap-2.5 border ${
            message.type === "ok"
              ? "bg-emerald-900/10 border-emerald-900/20 text-emerald-950"
              : message.type === "warn"
              ? "bg-amber-100 border-amber-700/30 text-amber-950"
              : "bg-red-900/10 border-red-900/20 text-red-950"
          }`}
        >
          {message.type === "warn" ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Step 1: Upload Garment Photos */}
      <div className="ub-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl text-ink flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-burgundy" />
              1. Upload Garment Photos
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              JPEG, PNG, WebP, or HEIC (up to 15 MB). Auto-sync for{" "}
              <a
                href="https://t.me/Ultrabondaa"
                target="_blank"
                rel="noreferrer"
                className="text-burgundy underline"
              >
                @Ultrabondaa
              </a>{" "}
              is active (new channel posts appear automatically).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTelegramSync}
              disabled={syncingTg}
              className="ub-btn-outline text-xs py-2 px-4"
            >
              {syncingTg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              {syncingTg ? "Syncing @Ultrabondaa..." : "Sync Last 50 from Telegram"}
            </button>
            {draftProduct && (
              <button
                type="button"
                onClick={() => {
                  setDraftProduct(null);
                  setMessage(null);
                }}
                className="text-xs text-burgundy hover:underline self-start"
              >
                Start New Draft
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            value={garmentHint}
            onChange={(e) => setGarmentHint(e.target.value)}
            placeholder="Optional hint (e.g. brown joggers, green shirt)"
            className="ub-input"
          />
          <select
            value={viewAngle}
            onChange={(e) => setViewAngle(e.target.value as ViewAngle)}
            className="ub-input"
          >
            <option value="FRONT">Angle: FRONT</option>
            <option value="BACK">Angle: BACK</option>
            <option value="SIDE">Angle: SIDE</option>
            <option value="DETAIL">Angle: DETAIL / LOGO</option>
          </select>

          <label className="ub-btn-primary cursor-pointer py-2.5 text-xs">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? "Uploading..." : `Upload ${viewAngle} Photo`}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadFile(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {draftProduct && (
          <div className="pt-2 space-y-3">
            <div className="flex flex-wrap gap-3">
              {draftProduct.assets
                .filter((a) => a.type === "ORIGINAL_IMAGE")
                .map((a) => (
                  <div key={a.id} className="relative w-24">
                    <img
                      src={a.publicUrl}
                      alt={a.viewAngle}
                      className="h-28 w-24 rounded-xl object-cover border border-ink/15"
                    />
                    <span className="mt-1 block text-center text-[10px] font-semibold uppercase text-ink-muted">
                      {a.viewAngle}
                    </span>
                  </div>
                ))}
            </div>

            <button
              type="button"
              onClick={handleProcess}
              disabled={processing}
              className="ub-btn-primary"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {processing ? "Running AI Pipeline..." : "2. Run AI 3D Studio Pipeline"}
            </button>
          </div>
        )}
      </div>

      {/* Step 2: Job Progress & Retry */}
      {draftProduct && draftProduct.aiJobs && draftProduct.aiJobs.length > 0 && (
        <div className="ub-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl text-ink">Pipeline Status</h3>
            <span className="rounded-full bg-burgundy/10 px-3 py-1 text-xs font-semibold text-burgundy">
              Product: {draftProduct.status.replaceAll("_", " ")}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {draftProduct.aiJobs.map((job) => {
              const info = STEP_LABELS[job.step];
              return (
                <div
                  key={job.id}
                  className="rounded-xl border border-ink/10 bg-white/70 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-sm font-medium text-ink">
                      {job.status === "SUCCEEDED" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      ) : job.status === "FAILED" ? (
                        <XCircle className="w-4 h-4 text-red-700" />
                      ) : (
                        <Loader2 className="w-4 h-4 text-burgundy animate-spin" />
                      )}
                      {info.en}
                    </div>
                    <p className="text-[11px] text-ink-muted">
                      {job.error || info.description}
                    </p>
                    <p className="text-[10px] text-ink-muted/80">
                      Provider: {job.provider || "queued"} · Attempts: {job.attempts}/{job.maxAttempts}
                    </p>
                  </div>

                  {job.status === "FAILED" && (
                    <button
                      type="button"
                      onClick={() => handleRetryJob(job.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-burgundy/30 px-2.5 py-1 text-[11px] font-medium text-burgundy hover:bg-burgundy hover:text-cream transition"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Before/After, 3D Preview, Edit & Publish */}
      {draftProduct && cleanedFront && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <div className="ub-card p-5 space-y-3">
              <h3 className="font-display text-lg text-ink">Before & After Preview</h3>
              <BeforeAfterSlider
                beforeUrl={frontAsset?.publicUrl || cleanedFront.publicUrl}
                afterUrl={cleanedFront.publicUrl}
              />
            </div>

            {has3DAsset && (
              <div className="ub-card p-5 space-y-3">
                <h3 className="font-display text-lg text-ink flex items-center gap-2">
                  <Box className="w-4 h-4 text-burgundy" />
                  3D Turntable Preview
                </h3>
                <Garment3DViewer
                  frontImageUrl={cleanedFront.publicUrl}
                  backImageUrl={backAsset?.publicUrl || cleanedFront.publicUrl}
                  productName={nameEn || "Draft"}
                  locale="en"
                  autoSpin={false}
                />
              </div>
            )}
          </div>

          <form onSubmit={handlePublish} className="lg:col-span-7 ub-card p-6 space-y-4">
            <h3 className="font-display text-2xl text-ink">3. Review, Edit & Publish</h3>
            <p className="text-xs text-ink-muted">
              AI drafts describe only visible features. Fabric composition, brand, measurements,
              and care instructions must be entered by staff.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Name (English)</label>
                <input required value={nameEn} onChange={(e) => setNameEn(e.target.value)} className="ub-input" />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Name (Amharic)</label>
                <input value={nameAm} onChange={(e) => setNameAm(e.target.value)} className="ub-input" />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink-muted block mb-1">Description (English)</label>
              <textarea rows={2} value={descEn} onChange={(e) => setDescEn(e.target.value)} className="ub-input" />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-muted block mb-1">Description (Amharic)</label>
              <textarea rows={2} value={descAm} onChange={(e) => setDescAm(e.target.value)} className="ub-input" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Category</label>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="ub-input">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Price (ETB)</label>
                <input required value={priceEtb} onChange={(e) => setPriceEtb(e.target.value)} className="ub-input" />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Color Name</label>
                <div className="flex gap-2">
                  <input value={colorName} onChange={(e) => setColorName(e.target.value)} className="ub-input" />
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="h-10 w-10 rounded-lg border border-ink/15 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-ink/10">
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Fabric (staff entry)</label>
                <input value={fabric} onChange={(e) => setFabric(e.target.value)} placeholder="e.g. 100% Cotton" className="ub-input" />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Brand (staff entry)</label>
                <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Ultra Bonda" className="ub-input" />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Measurements (staff entry)</label>
                <input value={measurements} onChange={(e) => setMeasurements(e.target.value)} placeholder="Chest / Inseam chart" className="ub-input" />
              </div>
              <div>
                <label className="text-xs font-medium text-ink-muted block mb-1">Care Notes (staff entry)</label>
                <input value={careNotes} onChange={(e) => setCareNotes(e.target.value)} placeholder="Cold wash, hang dry" className="ub-input" />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-2">
              <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={approve3D}
                  disabled={!has3DAsset}
                  onChange={(e) => setApprove3D(e.target.checked)}
                  className="accent-burgundy"
                />
                Approve & display AI 3D preview (uncheck to publish photos-only)
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-burgundy"
                />
                Feature on homepage
              </label>
            </div>

            <button type="submit" disabled={publishing} className="ub-btn-primary w-full py-3.5">
              <Send className="w-4 h-4" />
              {publishing ? "Publishing..." : "Approve & Publish to Storefront"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
