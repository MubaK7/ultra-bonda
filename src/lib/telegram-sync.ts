import { nowIso, readDb, uid, withTransaction } from "./demo-store";
import { saveLocalUpload } from "./storage";
import {
  downloadTelegramPhoto,
  extractTelegramMetadata,
  fetchTelegramChannelPhotos,
  ImportedTelegramAsset,
  inferCategorySlug,
} from "./telegram";
import { ProductStatus, ViewAngle } from "./types";

const DEFAULT_CHANNEL = process.env.TELEGRAM_CHANNEL || "Ultrabondaa";
const SYNC_COOLDOWN_MS = 45_000;

const globalSync = globalThis as unknown as {
  __ubTgLastSyncAt?: number;
  __ubTgInFlight?: Promise<SyncResult | null> | null;
};

export interface SyncResult {
  channel: string;
  photosFound: number;
  photosDownloaded: number;
  createdProducts: number;
  skippedDuplicates: number;
  checkedAt: string;
}

function buildProductTitle(
  metaTitle: string | null,
  sizes: string[],
  postId: number
): string {
  if (metaTitle) return metaTitle;
  const sizeHint = sizes.length > 0 ? ` (${sizes.join("/")})` : "";
  return `Ultra Bonda Drop #${postId}${sizeHint}`;
}

export async function upsertTelegramPostsIntoStore(params: {
  channel: string;
  items: ImportedTelegramAsset[];
  autoPublish?: boolean;
}): Promise<{ createdProducts: number; skippedDuplicates: number }> {
  const grouped = new Map<number, ImportedTelegramAsset[]>();
  for (const item of params.items) {
    const arr = grouped.get(item.postId) || [];
    arr.push(item);
    grouped.set(item.postId, arr);
  }

  return withTransaction((db) => {
    let createdProducts = 0;
    let skippedDuplicates = 0;
    const now = nowIso();

    const sortedEntries = Array.from(grouped.entries()).sort(([a], [b]) => a - b);
    for (const [postId, items] of sortedEntries) {
      const slug = `tg-${params.channel.toLowerCase()}-${postId}`;
      if (db.products.some((p) => p.slug === slug)) {
        skippedDuplicates += 1;
        continue;
      }

      const first = items[0];
      const meta = extractTelegramMetadata(first.caption);
      const title = buildProductTitle(meta.title, meta.sizes, postId);
      const catSlug = inferCategorySlug(first.caption);
      const category = db.categories.find((c) => c.slug === catSlug) || db.categories[0];

      const productId = uid("prod_tg");
      const priceEtb = meta.priceEtb || "2500.00";
      const isPriceFromCaption = Boolean(meta.priceEtb);
      const status: ProductStatus = params.autoPublish !== false ? "PUBLISHED" : "READY_FOR_REVIEW";

      // Insert at the top so newly posted Telegram items appear first in New Arrivals
      db.products.unshift({
        id: productId,
        slug,
        categoryId: category.id,
        nameEn: title,
        nameAm: title,
        descriptionEn:
          first.caption ||
          `Auto-imported from @${params.channel} (${first.telegramUrl}).`,
        descriptionAm:
          first.caption ||
          `ከ @${params.channel} ቴሌግራም ቻናል በራስ-ሰር የገባ ምርት (#${postId})።`,
        fabric: null,
        brand: `Ultra Bonda (@${params.channel})`,
        measurements: null,
        careNotes: isPriceFromCaption
          ? `Source: ${first.telegramUrl}`
          : `Placeholder price — verify at ${first.telegramUrl}`,
        priceEtb,
        compareAtEtb: null,
        status,
        featured: false,
        isNewArrival: true,
        isDemoData: !isPriceFromCaption,
        hasApproved3D: items.length >= 2,
        createdAt: first.postedAt || now,
        updatedAt: now,
      });

      const sizes = meta.sizes.length > 0 ? meta.sizes : ["M", "L", "XL"];
      const qtyPerBranch = meta.soldOut ? 0 : 2;
      for (const sz of sizes) {
        const variantId = uid("var_tg");
        db.variants.push({
          id: variantId,
          productId,
          size: sz,
          color: "As Shown",
          colorHex: "#524B47",
          sku: `UB-TG${postId}-${sz}`,
        });
        for (const br of db.branches) {
          const branchQty =
            meta.branchId && br.id !== meta.branchId ? 0 : qtyPerBranch;
          db.stock.push({
            variantId,
            branchId: br.id,
            quantity: branchQty,
            reserved: 0,
          });
        }
      }

      items.forEach((asset, idx) => {
        const angle: ViewAngle =
          idx === 0 ? "FRONT" : idx === 1 ? "BACK" : idx === 2 ? "SIDE" : "DETAIL";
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
          approved: status === "PUBLISHED",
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
          approved: status === "PUBLISHED",
          createdAt: now,
        });
      });

      createdProducts += 1;
    }

    if (createdProducts > 0) {
      db.auditLogs.unshift({
        id: uid("log"),
        userId: null,
        action: "TELEGRAM_AUTO_SYNC",
        entity: "integration",
        entityId: params.channel,
        details: {
          photosDownloaded: params.items.length,
          createdProducts,
          skippedDuplicates,
        },
        createdAt: now,
      });
    }

    return { createdProducts, skippedDuplicates };
  });
}

export async function syncTelegramChannel(options?: {
  channel?: string;
  limit?: number;
  maxPages?: number;
  timeoutMs?: number;
  autoPublish?: boolean;
}): Promise<SyncResult> {
  const channel = (options?.channel || DEFAULT_CHANNEL).trim();
  const limit = options?.limit ?? 50;
  const photos = await fetchTelegramChannelPhotos(channel, limit, {
    maxPages: options?.maxPages ?? 25,
    timeoutMs: options?.timeoutMs ?? 8000,
  });

  const db = await readDb();
  const existingSlugs = new Set(db.products.map((p) => p.slug));
  const newPhotos = photos.filter(
    (p) => !existingSlugs.has(`tg-${channel.toLowerCase()}-${p.postId}`)
  );

  const downloaded: ImportedTelegramAsset[] = [];
  for (const p of newPhotos) {
    const asset = await downloadTelegramPhoto(p, channel);
    if (asset) downloaded.push(asset);
  }

  const saved =
    downloaded.length > 0
      ? await upsertTelegramPostsIntoStore({
          channel,
          items: downloaded,
          autoPublish: options?.autoPublish ?? true,
        })
      : { createdProducts: 0, skippedDuplicates: photos.length - newPhotos.length };

  return {
    channel,
    photosFound: photos.length,
    photosDownloaded: downloaded.length,
    createdProducts: saved.createdProducts,
    skippedDuplicates: photos.length - newPhotos.length + saved.skippedDuplicates,
    checkedAt: nowIso(),
  };
}

/**
 * Lightweight background/on-request auto-sync:
 * Checks ONLY the newest page of https://t.me/s/Ultrabondaa at most once per 45s.
 * Silently no-ops if Telegram is slow/offline or inside Vitest.
 */
export async function ensureFreshTelegramSync(): Promise<SyncResult | null> {
  if (
    process.env.VITEST ||
    process.env.NODE_ENV === "test" ||
    process.env.AUTO_TELEGRAM_SYNC === "false"
  ) {
    return null;
  }

  const now = Date.now();
  if (globalSync.__ubTgLastSyncAt && now - globalSync.__ubTgLastSyncAt < SYNC_COOLDOWN_MS) {
    return null;
  }

  if (globalSync.__ubTgInFlight) {
    return globalSync.__ubTgInFlight;
  }

  globalSync.__ubTgLastSyncAt = now;
  const run = syncTelegramChannel({
    channel: DEFAULT_CHANNEL,
    limit: 20,
    maxPages: 1,
    timeoutMs: 3500,
    autoPublish: true,
  })
    .catch(() => null)
    .finally(() => {
      globalSync.__ubTgInFlight = null;
    });

  globalSync.__ubTgInFlight = run;
  return run;
}

export interface TelegramBotMessage {
  message_id: number;
  date?: number;
  caption?: string;
  text?: string;
  media_group_id?: string;
  chat?: { username?: string; title?: string };
  photo?: Array<{ file_id: string; file_size?: number; width: number; height: number }>;
}

/**
 * Instant push ingestion from Telegram Bot API channel_post webhook.
 * Downloads highest-res photo via Bot API getFile and adds/appends to store.
 */
export async function ingestTelegramBotChannelPost(post: TelegramBotMessage) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured.");
  }
  if (!post.photo || post.photo.length === 0) {
    return { ignored: true, reason: "Post has no photo." };
  }

  const channel = post.chat?.username || DEFAULT_CHANNEL;
  const bestPhoto = post.photo[post.photo.length - 1];
  const fileInfoRes = await fetch(
    `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(bestPhoto.file_id)}`,
    { signal: AbortSignal.timeout(8000) }
  );
  if (!fileInfoRes.ok) {
    throw new Error(`Telegram getFile failed (${fileInfoRes.status})`);
  }
  const fileInfo = (await fileInfoRes.json()) as {
    ok: boolean;
    result?: { file_path?: string };
  };
  const filePath = fileInfo.result?.file_path;
  if (!filePath) throw new Error("Missing file_path in Telegram getFile response.");

  const downloadRes = await fetch(
    `https://api.telegram.org/file/bot${botToken}/${filePath}`,
    { signal: AbortSignal.timeout(8000) }
  );
  if (!downloadRes.ok) {
    throw new Error(`Failed to download Telegram bot file (${downloadRes.status})`);
  }

  const buffer = Buffer.from(await downloadRes.arrayBuffer());
  const ext = filePath.toLowerCase().endsWith(".png") ? "png" : "jpg";
  const storageKey = `originals/telegram/${channel.toLowerCase()}-${post.message_id}-0.${ext}`;
  const saved = await saveLocalUpload(storageKey, buffer);

  const caption = (post.caption || post.text || "").trim();
  const meta = extractTelegramMetadata(caption);
  const postedAt = post.date ? new Date(post.date * 1000).toISOString() : nowIso();

  // If grouped album (media_group_id), attach additional angles to existing product if present
  if (post.media_group_id) {
    const attached = await withTransaction((db) => {
      const groupSlug = `tg-${channel.toLowerCase()}-grp-${post.media_group_id}`;
      const existing = db.products.find((p) => p.slug === groupSlug);
      if (!existing) return false;
      const existingCount = db.assets.filter(
        (a) => a.productId === existing.id && a.type === "ORIGINAL_IMAGE"
      ).length;
      const angle: ViewAngle =
        existingCount === 0 ? "FRONT" : existingCount === 1 ? "BACK" : existingCount === 2 ? "SIDE" : "DETAIL";
      db.assets.push({
        id: uid("ast_tg"),
        productId: existing.id,
        type: "ORIGINAL_IMAGE",
        viewAngle: angle,
        storageKey: saved.storageKey,
        publicUrl: saved.publicUrl,
        mimeType: ext === "png" ? "image/png" : "image/jpeg",
        sizeBytes: buffer.length,
        aiGenerated: false,
        approved: true,
        createdAt: nowIso(),
      });
      db.assets.push({
        id: uid("ast_tg_p"),
        productId: existing.id,
        type: "PROCESSED_IMAGE",
        viewAngle: angle,
        storageKey: saved.storageKey,
        publicUrl: saved.publicUrl,
        mimeType: ext === "png" ? "image/png" : "image/jpeg",
        sizeBytes: buffer.length,
        aiGenerated: false,
        approved: true,
        createdAt: nowIso(),
      });
      if (existingCount + 1 >= 2) {
        existing.hasApproved3D = true;
      }
      return true;
    });
    if (attached) {
      return { ok: true, attachedToGroup: post.media_group_id };
    }
  }

  const res = await upsertTelegramPostsIntoStore({
    channel,
    autoPublish: true,
    items: [
      {
        postId: post.message_id,
        photoIndex: 0,
        localUrl: saved.publicUrl,
        storageKey: saved.storageKey,
        sizeBytes: buffer.length,
        caption,
        parsedPriceEtb: meta.priceEtb,
        telegramUrl: `https://t.me/${channel}/${post.message_id}`,
        postedAt,
      },
    ],
  });

  // Tag media_group_id slug if grouped
  if (post.media_group_id) {
    await withTransaction((db) => {
      const created = db.products.find(
        (p) => p.slug === `tg-${channel.toLowerCase()}-${post.message_id}`
      );
      if (created) {
        created.slug = `tg-${channel.toLowerCase()}-grp-${post.media_group_id}`;
      }
    });
  }

  return { ok: true, ...res };
}
