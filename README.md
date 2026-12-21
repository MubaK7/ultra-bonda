# Ultra Bonda — AI-Powered Fashion E-Commerce (Addis Ababa, Ethiopia)

A full-stack luxury fashion boutique and **AI 3D Fashion Studio** web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Three.js**, **PostgreSQL / Prisma**, and **Vitest**.

---

## Features Implemented

### Customer Storefront (English & Amharic)
- Burgundy (`#6B0F2B`), Cream (`#F6F0E4`), and Black (`#111111`) luxury design system
- Playfair Display + Noto Serif Ethiopic headings; Inter + Noto Sans Ethiopic body typography
- Animated hero section with `prefers-reduced-motion` support
- New arrivals & featured pieces with 4:5 cards and hover front/back image swap
- Product search and filters: category, size, branch availability, and max price in ETB
- Lazy-loaded interactive **Three.js 3D turntable viewer** (drag to rotate, zoom, auto-rotate 360°, reset, WebGL photo fallback)
- Mandatory honest AI label on every 3D view: *"AI-generated preview. Check the photos for exact details."*
- Wishlist, shopping cart, checkout, and order tracking with private tracking token
- Delivery zones across Addis Ababa & major Ethiopian cities (Adama, Hawassa, Bahir Dar, Dire Dawa)
- Telebirr web checkout (server-verified signed webhook + idempotency) & Cash on Delivery
- Sharing links for Telegram & Facebook, plus native share sheet / copy link for Instagram & TikTok
- Editable boutique branches (`Megenagna` & `Piassa`) — map directions button unlocks **only** after a manager pins coordinates and marks verified

### Staff Dashboard & AI 3D Fashion Studio (`/staff/login`)
- Secure HMAC-signed HTTP-only session cookies with bcrypt-hashed passwords and role-based access (`MANAGER`, `STUDIO_STAFF`, `BRANCH_STAFF`, `DELIVERY_STAFF`)
- **AI 3D Studio pipeline**:
  1. Upload JPEG, PNG, WebP, or HEIC (up to 15 MB) tagged `FRONT`, `BACK`, `SIDE`, or `DETAIL`
  2. Automatic garment detection & segmentation adapter (SAM 3 on fal.ai / Demo mode)
  3. Clean product image generation preserving original pixels on a neutral backdrop
  4. Coverage rule check: **front-only photo produces a clean image only** and requests additional angles before honest 3D reconstruction
  5. Multi-view 3D reconstruction adapter (Tripo API / Demo Three.js turntable)
  6. 360° studio-lit video step (headless Three.js + FFmpeg in worker / Demo mode)
  7. Vision LLM bilingual drafting (visible features only; fabric, brand, measurements, and care left for staff)
  8. Draggable Before-and-After preview slider
  9. Approve 3D or reject 3D (publish photos-only), retry failed steps without repeating succeeded steps, and publish
- Inventory & branch stock management with low-stock alerts (`≤ 2`)
- Order status workflow & delivery management
- Sales analytics (revenue, branch breakdown, payment method breakdown, low-stock alerts)
- Branch address editor & location verification toggle

---

## Quick Start (Demo Mode — No External Credentials Required)

```bash
cd ultra-bonda
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

When `DEMO_MODE=true` (or when AI/Telebirr credentials are unset), the app displays a visible **`DEMO MODE: no real AI processing`** banner and uses a persistent local JSON store (`.data/ultra-bonda-db.json`) mirroring the PostgreSQL Prisma schema with atomic serialized transactions.

### Demo Staff Accounts (password: `ultrabonda2026`)
| Role | Email |
|---|---|
| Manager (full access) | `manager@ultrabonda.et` |
| Studio Staff (AI 3D Studio) | `studio@ultrabonda.et` |
| Branch Staff (Inventory) | `branch@ultrabonda.et` |
| Delivery Staff (Deliveries) | `delivery@ultrabonda.et` |

### Sample Demo Products Included
- **Tailored Brown Fleece Joggers** (`front` & `back` demo studio images, marked `Demo Data`)
- **Sage Green Striped Button-Up Shirt** (`front` & `back` demo studio images, marked `Demo Data`)

---

## Production Setup (PostgreSQL, Worker, S3, AI & Telebirr)

1. Provision **PostgreSQL 16+**, **FFmpeg**, and an **S3-compatible bucket** (Cloudflare R2 or AWS S3).
2. Configure all variables in `.env` (see `.env.example`):
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `DEMO_MODE=false`
   - `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
   - `FAL_KEY` (SAM 3 segmentation)
   - `TRIPO_API_KEY` (multi-view image-to-3D GLB)
   - `LLM_API_KEY`, `LLM_MODEL` (vision LLM bilingual copy drafting)
   - `TELEBIRR_FABRIC_APP_ID`, `TELEBIRR_APP_SECRET`, `TELEBIRR_MERCHANT_APP_ID`, `TELEBIRR_MERCHANT_CODE`, `TELEBIRR_PRIVATE_KEY`, `TELEBIRR_PUBLIC_KEY`, `TELEBIRR_NOTIFY_URL`, `TELEBIRR_REDIRECT_URL`
3. Run database migrations and seed:
   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```
   Five SQL migrations are included under `prisma/migrations/`:
   1. `0001_users_roles_branches`
   2. `0002_catalog_variants_stock`
   3. `0003_assets_ai_jobs`
   4. `0004_orders_payments_deliveries`
   5. `0005_wishlists_audit_logs`
4. Start the web app and background worker in separate terminals:
   ```bash
   npm run dev     # Web app
   npm run worker  # AI 3D Studio worker
   ```

---

## Running Tests

```bash
npm test
```

Test suites cover:
- Exact decimal ETB pricing & formatting (no floating-point arithmetic)
- Honest angle coverage rules (front-only blocks 3D & requests back view)
- AI job state transitions & retry limits
- Telebirr signature verification & forged/repeated webhook idempotency
- Concurrent stock reservation (two customers cannot both buy the last item)
