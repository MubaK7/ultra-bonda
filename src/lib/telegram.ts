import fs from "fs/promises";
import path from "path";

export interface TelegramPostPhoto {
  postId: number;
  photoIndex: number;
  imageUrl: string;
  caption: string;
  parsedPriceEtb: string | null;
  telegramUrl: string;
  postedAt: string | null;
}

export interface ImportedTelegramAsset {
  postId: number;
  photoIndex: number;
  localUrl: string;
  storageKey: string;
  sizeBytes: number;
  caption: string;
  parsedPriceEtb: string | null;
  telegramUrl: string;
  postedAt: string | null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)));
}

/**
 * Extracts a price in ETB ONLY if explicitly stated in the Telegram caption.
 * Never fabricates prices.
 */
export function extractExplicitPriceEtb(caption: string): string | null {
  const patterns = [
    /(?:price|ዋጋ)?\s*[:\-]?\s*([1-9]\d{2,5}(?:,\d{3})?(?:\.\d{1,2})?)\s*(?:etb|birr|br|ብር)\b/i,
    /\b(?:etb|birr|br|ብር)\s*[:\-]?\s*([1-9]\d{2,5}(?:,\d{3})?(?:\.\d{1,2})?)/i,
  ];
  for (const re of patterns) {
    const match = caption.match(re);
    if (match?.[1]) {
      const numeric = Number(match[1].replace(/,/g, ""));
      if (Number.isFinite(numeric) && numeric >= 50 && numeric <= 500000) {
        return numeric.toFixed(2);
      }
    }
  }
  return null;
}

function parsePostsFromHtml(channel: string, html: string): {
  photos: TelegramPostPhoto[];
  minPostId: number | null;
} {
  const photos: TelegramPostPhoto[] = [];
  let minPostId: number | null = null;

  // Split HTML into message widgets
  const chunks = html.split(/<div class="tgme_widget_message_wrap /g).slice(1);
  for (const chunk of chunks) {
    const postMatch = chunk.match(new RegExp(`data-post="${channel}\\/(\\d+)"`, "i"));
    if (!postMatch) continue;
    const postId = Number(postMatch[1]);
    if (minPostId === null || postId < minPostId) {
      minPostId = postId;
    }

    const timeMatch = chunk.match(/<time datetime="([^"]+)"/);
    const postedAt = timeMatch?.[1] || null;

    const textMatch = chunk.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/);
    const caption = textMatch
      ? decodeHtmlEntities(
          textMatch[1]
            .replace(/<br\s*\/?>/gi, "\n")
            .replace(/<[^>]+>/g, "")
            .trim()
        )
      : "";

    const parsedPriceEtb = extractExplicitPriceEtb(caption);
    const telegramUrl = `https://t.me/${channel}/${postId}`;

    // Extract all photo background URLs in this post (grouped albums supported)
    const photoMatches = [...chunk.matchAll(/tgme_widget_message_photo_wrap[^>]*style="[^"]*background-image:url\('([^']+)'\)/g)];
    const uniqueUrls = Array.from(new Set(photoMatches.map((m) => m[1])));

    uniqueUrls.forEach((url, idx) => {
      if (url.startsWith("http")) {
        photos.push({
          postId,
          photoIndex: idx,
          imageUrl: url,
          caption,
          parsedPriceEtb,
          telegramUrl,
          postedAt,
        });
      }
    });
  }

  return { photos, minPostId };
}

/**
 * Fetches the last `limit` photos from a public Telegram channel via its
 * standard public web preview (https://t.me/s/<channel>).
 */
export async function fetchTelegramChannelPhotos(
  channelHandle: string,
  limit = 50
): Promise<TelegramPostPhoto[]> {
  const channel = channelHandle.replace(/^https?:\/\/t\.me\/(s\/)?/i, "").replace(/^@/, "").split(/[/?]/)[0];
  if (!channel) throw new Error("Invalid Telegram channel handle.");

  const collected: TelegramPostPhoto[] = [];
  const seenKeys = new Set<string>();
  let before: number | null = null;
  let pagesFetched = 0;
  const maxPages = 25;

  while (collected.length < limit && pagesFetched < maxPages) {
    const url = before
      ? `https://t.me/s/${encodeURIComponent(channel)}?before=${before}`
      : `https://t.me/s/${encodeURIComponent(channel)}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; UltraBondaBot/1.0)",
      },
    });
    if (!res.ok) {
      throw new Error(`Telegram preview returned HTTP ${res.status}`);
    }

    const html = await res.text();
    const { photos, minPostId } = parsePostsFromHtml(channel, html);

    if (photos.length === 0 && minPostId === null) break;

    // Sort newest first inside the page
    photos.sort((a, b) => (b.postId !== a.postId ? b.postId - a.postId : a.photoIndex - b.photoIndex));

    for (const p of photos) {
      const key = `${p.postId}-${p.photoIndex}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        collected.push(p);
      }
    }

    if (minPostId === null || (before !== null && minPostId >= before)) {
      break;
    }
    before = minPostId;
    pagesFetched += 1;
  }

  // Return the newest `limit` photos sorted newest -> oldest
  collected.sort((a, b) => (b.postId !== a.postId ? b.postId - a.postId : a.photoIndex - b.photoIndex));
  return collected.slice(0, limit);
}

export async function downloadTelegramPhoto(
  photo: TelegramPostPhoto,
  channel = "Ultrabondaa"
): Promise<ImportedTelegramAsset | null> {
  try {
    const res = await fetch(photo.imageUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; UltraBondaBot/1.0)" },
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < 1000) return null;

    const ext = (res.headers.get("content-type") || "").includes("png") ? "png" : "jpg";
    const filename = `${channel.toLowerCase()}-${photo.postId}-${photo.photoIndex}.${ext}`;
    const storageKey = `originals/telegram/${filename}`;
    const fullPath = path.join(process.cwd(), "public", "uploads", storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);

    return {
      postId: photo.postId,
      photoIndex: photo.photoIndex,
      localUrl: `/uploads/${storageKey.replace(/\\/g, "/")}`,
      storageKey,
      sizeBytes: buffer.length,
      caption: photo.caption,
      parsedPriceEtb: photo.parsedPriceEtb,
      telegramUrl: photo.telegramUrl,
      postedAt: photo.postedAt,
    };
  } catch {
    return null;
  }
}
