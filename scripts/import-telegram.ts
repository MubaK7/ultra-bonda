/**
 * Imports the last 50 photos from public Telegram channel https://t.me/Ultrabondaa
 * into public/uploads/originals/telegram/ and creates draft/published-ready records
 * in the Ultra Bonda store database.
 *
 * Run with: npx tsx scripts/import-telegram.ts
 */
import { downloadTelegramPhoto, fetchTelegramChannelPhotos } from "../src/lib/telegram";
import { nowIso, uid, withTransaction } from "../src/lib/demo-store";
import { ViewAngle } from "../src/lib/types";

const CHANNEL = "Ultrabondaa";
const LIMIT = 50;

function inferCategorySlug(text: string): string {
  const t = text.toLowerCase();
  if (/jogger|pant|trouser|jean|cargo|short|sweatpant|ሱሪ/.test(t)) return "bottoms";
  if (/shirt|polo|tee|t-shirt|top|blouse|ሸሚዝ/.test(t)) return "shirts";
  if (/jacket|coat|hoodie|sweater|blazer|cardigan|ጃኬት/.test(t)) return "outerwear";
  return "essentials";
}

async function main() {
  console.log(`Fetching last ${LIMIT} photos from https://t.me/s/${CHANNEL} ...`);
  const photos = await fetchTelegramChannelPhotos(CHANNEL, LIMIT);
  console.log(`Found ${photos.length} photo entries.`);

  const downloaded = [];
  for (const p of photos) {
    const res = await downloadTelegramPhoto(p, CHANNEL);
    if (res) {
      downloaded.push(res);
      process.stdout.write(`.`);
    }
  }
  console.log(`\nDownloaded ${downloaded.length} photo files into public/uploads/originals/telegram/.`);

  // Group by Telegram postId
  const grouped = new Map<number, typeof downloaded>();
  for (const item of downloaded) {
    const arr = grouped.get(item.postId) || [];
    arr.push(item);
    grouped.set(item.postId, arr);
  }

  const summary = await withTransaction((db) => {
    let created = 0;
    let skipped = 0;
    const now = nowIso();

    const sortedEntries = Array.from(grouped.entries()).sort(([a], [b]) => b - a);
    for (const [postId, items] of sortedEntries) {
      const slug = `tg-ultrabondaa-${postId}`;
      if (db.products.some((p) => p.slug === slug)) {
        skipped += 1;
        continue;
      }

      const first = items[0];
      const cleanLines = first.caption
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith("@") && !l.startsWith("http"));
      const title =
        cleanLines[0]?.replace(/\s+/g, " ").slice(0, 70) ||
        `Ultra Bonda Drop #${postId}`;

      const catSlug = inferCategorySlug(first.caption);
      const category = db.categories.find((c) => c.slug === catSlug) || db.categories[0];

      const productId = uid("prod_tg");
      const priceEtb = first.parsedPriceEtb || "2500.00"; // Demo placeholder if not in caption
      const isPriceFromCaption = Boolean(first.parsedPriceEtb);

      db.products.push({
        id: productId,
        slug,
        categoryId: category.id,
        nameEn: title,
        nameAm: title,
        descriptionEn:
          first.caption ||
          `Imported from @${CHANNEL} Telegram post #${postId}. Review price, sizes, and fabric details in Staff Studio.`,
        descriptionAm:
          first.caption ||
          `ከ @${CHANNEL} ቴሌግራም ቻናል የመጣ ምርት (#${postId})። እባክዎ ዋጋና ዝርዝር ያረጋግጡ።`,
        fabric: null,
        brand: "Ultra Bonda (@Ultrabondaa)",
        measurements: null,
        careNotes: isPriceFromCaption
          ? `Imported from https://t.me/${CHANNEL}/${postId}`
          : `Price is placeholder — verify from https://t.me/${CHANNEL}/${postId}`,
        priceEtb,
        compareAtEtb: null,
        status: "PUBLISHED", // Publish immediately so user can browse all imported photos on the storefront
        featured: created < 4,
        isNewArrival: true,
        isDemoData: !isPriceFromCaption,
        hasApproved3D: items.length >= 2,
        createdAt: first.postedAt || now,
        updatedAt: now,
      });

      // Add default size variants so items can be tested in cart right away
      for (const sz of ["M", "L", "XL"]) {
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
          db.stock.push({
            variantId,
            branchId: br.id,
            quantity: 2,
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
          approved: true,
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
          approved: true,
          createdAt: now,
        });
      });

      created += 1;
    }

    db.auditLogs.unshift({
      id: uid("log"),
      userId: "usr_manager",
      action: "TELEGRAM_CHANNEL_IMPORT",
      entity: "integration",
      entityId: CHANNEL,
      details: { photosDownloaded: downloaded.length, productsCreated: created, skipped },
      createdAt: now,
    });

    return { created, skipped, totalPostsFound: grouped.size };
  });

  console.log("Import complete:", summary);
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
