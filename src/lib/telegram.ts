import { saveLocalUpload } from "./storage";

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

export interface TelegramCaptionMetadata {
  title: string | null;
  priceEtb: string | null;
  sizes: string[];
  branchId: string | null;
  soldOut: boolean;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+/g, " ");
}

/**
 * Extracts a price in ETB ONLY if explicitly stated in the Telegram caption.
 * Supports both "price : 1500" / "ዋጋ: 1500" and "1500 ETB / birr / ብር".
 * Never fabricates prices.
 */
export function extractExplicitPriceEtb(caption: string): string | null {
  const clean = decodeHtmlEntities(caption);
  const numPattern = "([1-9]\\d{0,2}(?:,\\d{3})+|[1-9]\\d{1,5})(?:\\.\\d{1,2})?";
  const patterns = [
    new RegExp(`(?:^|\\n)\\s*(?:price|ዋጋ)\\s*[:\\-]\\s*${numPattern}\\b`, "i"),
    new RegExp(`\\b${numPattern}\\s*(?:etb|birr|br|ብር)\\b`, "i"),
    new RegExp(`\\b(?:etb|birr|br|ብር)\\s*[:\\-]?\\s*${numPattern}\\b`, "i"),
  ];
  for (const re of patterns) {
    const match = clean.match(re);
    if (match?.[1]) {
      const numeric = Number(match[1].replace(/,/g, ""));
      if (Number.isFinite(numeric) && numeric >= 50 && numeric <= 500000) {
        return numeric.toFixed(2);
      }
    }
  }
  return null;
}

export function extractTelegramMetadata(caption: string): TelegramCaptionMetadata {
  const clean = decodeHtmlEntities(caption).trim();
  const priceEtb = extractExplicitPriceEtb(clean);

  // Sizes (e.g. "Size : XL" or "Sizes: M, L, XL")
  const sizes: string[] = [];
  const sizeLine = clean.match(/(?:^|\n)\s*sizes?\s*[:\-]\s*([^\n]+)/i);
  if (sizeLine?.[1]) {
    const tokens = sizeLine[1]
      .toUpperCase()
      .split(/[,/|\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^(XS|S|M|L|XL|XXL|2XL|3XL|\d{2})$/.test(s));
    for (const t of tokens) {
      if (!sizes.includes(t)) sizes.push(t);
    }
  }

  // Branch location
  let branchId: string | null = null;
  if (/መገናኛ|megenagna/i.test(clean)) branchId = "br_megenagna";
  else if (/ፒያሳ|piassa/i.test(clean)) branchId = "br_piassa";

  // Sold out marker
  const soldOut = /sold\s*out|ተሽጧል|❌\s*sold/i.test(clean);

  // Meaningful non-metadata title line
  const metaLineRe = /^(size|sizes|price|ዋጋ|location|አድራሻ|inbox|contact|tel|phone|❌|✅)/i;
  const candidateLines = clean
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("@") && !l.startsWith("http") && !metaLineRe.test(l));

  const title = candidateLines[0]?.slice(0, 72) || null;

  return {
    title,
    priceEtb,
    sizes,
    branchId,
    soldOut,
  };
}

export function inferCategorySlug(text: string): string {
  const t = text.toLowerCase();
  if (/jogger|pant|trouser|jean|cargo|short|sweatpant|ሱሪ/.test(t)) return "bottoms";
  if (/shirt|polo|tee|t-shirt|top|blouse|ሸሚዝ/.test(t)) return "shirts";
  if (/jacket|coat|hoodie|sweater|blazer|cardigan|ጃኬት/.test(t)) return "outerwear";
  return "essentials";
}

export function parsePostsFromHtml(
  channel: string,
  html: string
): {
  photos: TelegramPostPhoto[];
  minPostId: number | null;
} {
  const photos: TelegramPostPhoto[] = [];
  let minPostId: number | null = null;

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

    const textMatch = chunk.match(
      /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/
    );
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

    const photoMatches = [
      ...chunk.matchAll(
        /tgme_widget_message_photo_wrap[^>]*style="[^"]*background-image:url\('([^']+)'\)/g
      ),
    ];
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
 * Fetches photos from the public Telegram web preview (https://t.me/s/<channel>).
 */
export async function fetchTelegramChannelPhotos(
  channelHandle: string,
  limit = 50,
  options?: { maxPages?: number; timeoutMs?: number }
): Promise<TelegramPostPhoto[]> {
  const channel = channelHandle
    .replace(/^https?:\/\/t\.me\/(s\/)?/i, "")
    .replace(/^@/, "")
    .split(/[/?]/)[0];
  if (!channel) throw new Error("Invalid Telegram channel handle.");

  const collected: TelegramPostPhoto[] = [];
  const seenKeys = new Set<string>();
  let before: number | null = null;
  let pagesFetched = 0;
  const maxPages = options?.maxPages ?? 25;
  const timeoutMs = options?.timeoutMs ?? 8000;

  while (collected.length < limit && pagesFetched < maxPages) {
    const url = before
      ? `https://t.me/s/${encodeURIComponent(channel)}?before=${before}`
      : `https://t.me/s/${encodeURIComponent(channel)}`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; UltraBondaBot/1.0)",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      throw new Error(`Telegram preview returned HTTP ${res.status}`);
    }

    const html = await res.text();
    const { photos, minPostId } = parsePostsFromHtml(channel, html);

    if (photos.length === 0 && minPostId === null) break;

    photos.sort((a, b) =>
      b.postId !== a.postId ? b.postId - a.postId : a.photoIndex - b.photoIndex
    );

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

  collected.sort((a, b) =>
    b.postId !== a.postId ? b.postId - a.postId : a.photoIndex - b.photoIndex
  );
  return collected.slice(0, limit);
}

export async function downloadTelegramPhoto(
  photo: TelegramPostPhoto,
  channel = "Ultrabondaa"
): Promise<ImportedTelegramAsset | null> {
  try {
    const res = await fetch(photo.imageUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; UltraBondaBot/1.0)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < 1000) return null;

    const ext = (res.headers.get("content-type") || "").includes("png") ? "png" : "jpg";
    const filename = `${channel.toLowerCase()}-${photo.postId}-${photo.photoIndex}.${ext}`;
    const storageKey = `originals/telegram/${filename}`;
    const saved = await saveLocalUpload(storageKey, buffer);

    return {
      postId: photo.postId,
      photoIndex: photo.photoIndex,
      localUrl: saved.publicUrl,
      storageKey: saved.storageKey,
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
