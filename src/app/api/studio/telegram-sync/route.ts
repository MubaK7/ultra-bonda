import { NextRequest, NextResponse } from "next/server";
import { canAccessStudio, getSessionUser } from "@/lib/auth";
import { downloadTelegramPhoto, fetchTelegramChannelPhotos } from "@/lib/telegram";
import { nowIso, uid, withTransaction } from "@/lib/demo-store";
import { ViewAngle } from "@/lib/types";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !canAccessStudio(user.role)) {
    return NextResponse.json({ error: "Studio staff access required." }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      channel?: string;
      limit?: number;
    };
    const channel = (body.channel || "Ultrabondaa").trim();
    const limit = Math.min(50, Math.max(1, Number(body.limit) || 50));

    const photos = await fetchTelegramChannelPhotos(channel, limit);
    if (photos.length === 0) {
      return NextResponse.json(
        { error: "No photos found on the public Telegram channel preview." },
        { status: 404 }
      );
    }

    const downloaded = [];
    for (const p of photos) {
      const asset = await downloadTelegramPhoto(p, channel);
      if (asset) downloaded.push(asset);
    }

    // Group downloaded photos by postId so each Telegram post becomes a draft/product
    const grouped = new Map<number, typeof downloaded>();
    for (const item of downloaded) {
      const list = grouped.get(item.postId) || [];
      list.push(item);
      grouped.set(item.postId, list);
    }

    const result = await withTransaction((db) => {
      let createdProducts = 0;
      let skippedDuplicates = 0;
      const now = nowIso();

      for (const [postId, items] of grouped.entries()) {
        const slug = `tg-ultrabondaa-${postId}`;
        if (db.products.some((p) => p.slug === slug)) {
          skippedDuplicates += 1;
          continue;
        }

        const first = items[0];
        const cleanLines = first.caption
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        const title = cleanLines[0]?.slice(0, 72) || `Ultra Bonda Telegram Post #${postId}`;
        const productId = uid("prod_tg");
        const hasMultiple = items.length >= 2;
        const priceEtb = first.parsedPriceEtb || "0.00";

        db.products.push({
          id: productId,
          slug,
          categoryId: db.categories[3]?.id || db.categories[0]?.id || "cat_essentials",
          nameEn: title,
          nameAm: title,
          descriptionEn:
            first.caption ||
            `Imported from Telegram channel https://t.me/Ultrabondaa/${postId}. Staff review required before publishing price, fabric, and details.`,
          descriptionAm:
            first.caption ||
            `ከቴሌግራም ቻናል https://t.me/Ultrabondaa/${postId} የመጣ። ዋጋና ዝርዝር በሰራተኞች ይረጋገጣል።`,
          fabric: null,
          brand: "Ultra Bonda (@Ultrabondaa)",
          measurements: null,
          careNotes: null,
          priceEtb,
          compareAtEtb: null,
          status: hasMultiple ? "READY_FOR_REVIEW" : "DRAFT",
          featured: false,
          isNewArrival: true,
          isDemoData: priceEtb === "0.00",
          hasApproved3D: false,
          createdAt: first.postedAt || now,
          updatedAt: now,
        });

        items.forEach((asset, idx) => {
          const angle: ViewAngle = idx === 0 ? "FRONT" : idx === 1 ? "BACK" : idx === 2 ? "SIDE" : "DETAIL";
          db.assets.push({
            id: uid("ast_tg"),
            productId,
            type: "ORIGINAL_IMAGE",
            viewAngle: angle,
            storageKey: asset.storageKey,
            publicUrl: asset.localUrl,
            mimeType: asset.localUrl.endsWith(".png") ? "image/png" : "image/jpeg",
            sizeBytes: asset.sizeBytes,
            aiGenerated: false,
            approved: false,
            createdAt: now,
          });
          db.assets.push({
            id: uid("ast_tg_p"),
            productId,
            type: "PROCESSED_IMAGE",
            viewAngle: angle,
            storageKey: asset.storageKey,
            publicUrl: asset.localUrl,
            mimeType: asset.localUrl.endsWith(".png") ? "image/png" : "image/jpeg",
            sizeBytes: asset.sizeBytes,
            aiGenerated: false,
            approved: false,
            createdAt: now,
          });
        });

        createdProducts += 1;
      }

      db.auditLogs.unshift({
        id: uid("log"),
        userId: user.id,
        action: "TELEGRAM_SYNC",
        entity: "integration",
        entityId: channel,
        details: { photosDownloaded: downloaded.length, createdProducts, skippedDuplicates },
        createdAt: now,
      });

      return { photosDownloaded: downloaded.length, createdProducts, skippedDuplicates };
    });

    return NextResponse.json({
      ok: true,
      channel,
      photosFound: photos.length,
      ...result,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Telegram sync failed." },
      { status: 500 }
    );
  }
}
