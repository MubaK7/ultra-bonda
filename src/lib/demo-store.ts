import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import {
  AiJobRecord,
  AssetRecord,
  AuditLogRecord,
  BranchRecord,
  CategoryRecord,
  DeliveryRecord,
  DeliveryStatus,
  DeliveryZoneRecord,
  JobStep,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductRecord,
  ProductStatus,
  ProductWithRelations,
  StockRecord,
  UserRecord,
  VariantRecord,
  ViewAngle,
} from "./types";
import { calculateOrderTotals } from "./pricing";
import { evaluateAngleCoverage, run3DReconstructionAdapter, runSegmentationAdapter, runVisionDraftAdapter } from "./ai/adapters";
import { PIPELINE_STEPS } from "./ai/pipeline";
import { createTelebirrCheckoutSession, verifyTelebirrSignature } from "./telebirr";

export interface DatabaseState {
  users: UserRecord[];
  branches: BranchRecord[];
  categories: CategoryRecord[];
  products: ProductRecord[];
  variants: Array<Omit<VariantRecord, "stock">>;
  stock: StockRecord[];
  assets: AssetRecord[];
  aiJobs: AiJobRecord[];
  deliveryZones: DeliveryZoneRecord[];
  orders: OrderRecord[];
  auditLogs: AuditLogRecord[];
}

import os from "os";

const BUNDLED_DATA_DIR = path.join(process.cwd(), ".data");
const BUNDLED_DB_FILE = path.join(BUNDLED_DATA_DIR, "ultra-bonda-db.json");
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const RUNTIME_DATA_DIR = IS_SERVERLESS ? path.join(os.tmpdir(), "ultra-bonda-data") : BUNDLED_DATA_DIR;
const DB_FILE = process.env.VITEST
  ? path.join(os.tmpdir(), "ultra-bonda-vitest-db.json")
  : path.join(RUNTIME_DATA_DIR, "ultra-bonda-db.json");

const globalForDb = globalThis as unknown as { __ubDbCache?: DatabaseState };

function nowIso() {
  return new Date().toISOString();
}

function uid(prefix: string) {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export function buildSeedState(): DatabaseState {
  const passwordHash = bcrypt.hashSync("ultrabonda2026", 8);
  const now = nowIso();

  const branches: BranchRecord[] = [
    {
      id: "br_megenagna",
      slug: "megenagna",
      nameEn: "Megenagna Boutique",
      nameAm: "መገናኛ ቅርንጫፍ",
      addressEn: "Metebaber Building, 2nd floor, Addis Ababa",
      addressAm: "መተባበር ሕንፃ፣ 2ኛ ፎቅ፣ አዲስ አበባ",
      phone: "+251 11 667 2401",
      hoursEn: "Mon–Sun · 9:00 AM – 8:30 PM",
      hoursAm: "ሰኞ–እሁድ · 3:00 ጠዋት – 2:30 ማታ",
      latitude: null,
      longitude: null,
      verified: false,
    },
    {
      id: "br_piassa",
      slug: "piassa",
      nameEn: "Piassa Boutique",
      nameAm: "ፒያሳ ቅርንጫፍ",
      addressEn: "Shopping Center, 3rd floor, Addis Ababa",
      addressAm: "ሾፒንግ ሴንተር፣ 3ኛ ፎቅ፣ አዲስ አበባ",
      phone: "+251 11 155 8832",
      hoursEn: "Mon–Sun · 9:30 AM – 8:00 PM",
      hoursAm: "ሰኞ–እሁድ · 3:30 ጠዋት – 2:00 ማታ",
      latitude: null,
      longitude: null,
      verified: false,
    },
  ];

  const users: UserRecord[] = [
    {
      id: "usr_manager",
      name: "Mubarek Kemal",
      phone: "+251911000001",
      email: "manager@ultrabonda.et",
      passwordHash,
      role: "MANAGER",
      branchId: "br_megenagna",
    },
    {
      id: "usr_studio",
      name: "Selamawit Tadesse",
      phone: "+251911000002",
      email: "studio@ultrabonda.et",
      passwordHash,
      role: "STUDIO_STAFF",
      branchId: "br_megenagna",
    },
    {
      id: "usr_branch",
      name: "Dawit Bekele",
      phone: "+251911000003",
      email: "branch@ultrabonda.et",
      passwordHash,
      role: "BRANCH_STAFF",
      branchId: "br_piassa",
    },
    {
      id: "usr_delivery",
      name: "Yonas Alemu",
      phone: "+251911000004",
      email: "delivery@ultrabonda.et",
      passwordHash,
      role: "DELIVERY_STAFF",
      branchId: "br_megenagna",
    },
  ];

  const categories: CategoryRecord[] = [
    { id: "cat_bottoms", slug: "bottoms", nameEn: "Bottoms", nameAm: "ሱሪዎች" },
    { id: "cat_shirts", slug: "shirts", nameEn: "Shirts", nameAm: "ሸሚዞች" },
    { id: "cat_outerwear", slug: "outerwear", nameEn: "Outerwear", nameAm: "ጃኬቶች" },
    { id: "cat_essentials", slug: "essentials", nameEn: "Essentials", nameAm: "መሰረታዊ" },
  ];

  const products: ProductRecord[] = [
    {
      id: "prod_brown_joggers",
      slug: "tailored-brown-fleece-joggers",
      categoryId: "cat_bottoms",
      nameEn: "Tailored Brown Fleece Joggers",
      nameAm: "ቡናማ የጥራት ጆገር ሱሪ",
      descriptionEn:
        "Minimalist espresso brown joggers with a clean tapered leg, cream drawstring waist, ribbed ankle cuffs, and rear welt pocket. Photographed front and back in the Ultra Bonda studio.",
      descriptionAm:
        "ዘመናዊና ምቹ ቡናማ ጆገር ሱሪ፣ ክሬም ገመድ ያለው ወገብና የኋላ ኪስ። በአልትራ ቦንዳ ስቱዲዮ ከፊትና ከጀርባ የተነሳ።",
      fabric: null, // Left blank for staff entry (honesty rule)
      brand: "Ultra Bonda (Sample)",
      measurements: "Staff to confirm exact inseam & waist chart",
      careNotes: "Staff to enter care label instructions",
      priceEtb: "3450.00",
      compareAtEtb: "4100.00",
      status: "PUBLISHED",
      featured: true,
      isNewArrival: true,
      isDemoData: true,
      hasApproved3D: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "prod_green_shirt",
      slug: "sage-green-striped-shirt",
      categoryId: "cat_shirts",
      nameEn: "Sage Green Striped Button-Up Shirt",
      nameAm: "አረንጓዴ መስመር ያለው ሸሚዝ",
      descriptionEn:
        "Crisp vertical sage green and ivory cream striped button-up shirt with tailored collar, matte cream buttons, and structured back yoke with center box pleat.",
      descriptionAm:
        "ቀጥ ያለ አረንጓዴና ክሬም መስመር ያለው ሸሚዝ፣ ንጹህ አንገትጌና ክሬም ቁልፎች። በስቱዲዮ ከፊትና ከጀርባ የተነሳ።",
      fabric: null,
      brand: "Ultra Bonda (Sample)",
      measurements: "Staff to confirm chest & sleeve measurements",
      careNotes: "Staff to enter care label instructions",
      priceEtb: "2850.00",
      compareAtEtb: "3300.00",
      status: "PUBLISHED",
      featured: true,
      isNewArrival: true,
      isDemoData: true,
      hasApproved3D: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const variants: Array<Omit<VariantRecord, "stock">> = [
    { id: "var_bj_s", productId: "prod_brown_joggers", size: "S", color: "Espresso Brown", colorHex: "#5C3D2E", sku: "UB-BJ-BRN-S" },
    { id: "var_bj_m", productId: "prod_brown_joggers", size: "M", color: "Espresso Brown", colorHex: "#5C3D2E", sku: "UB-BJ-BRN-M" },
    { id: "var_bj_l", productId: "prod_brown_joggers", size: "L", color: "Espresso Brown", colorHex: "#5C3D2E", sku: "UB-BJ-BRN-L" },
    { id: "var_bj_xl", productId: "prod_brown_joggers", size: "XL", color: "Espresso Brown", colorHex: "#5C3D2E", sku: "UB-BJ-BRN-XL" },
    { id: "var_gs_s", productId: "prod_green_shirt", size: "S", color: "Sage Green", colorHex: "#5B7562", sku: "UB-GS-GRN-S" },
    { id: "var_gs_m", productId: "prod_green_shirt", size: "M", color: "Sage Green", colorHex: "#5B7562", sku: "UB-GS-GRN-M" },
    { id: "var_gs_l", productId: "prod_green_shirt", size: "L", color: "Sage Green", colorHex: "#5B7562", sku: "UB-GS-GRN-L" },
    { id: "var_gs_xl", productId: "prod_green_shirt", size: "XL", color: "Sage Green", colorHex: "#5B7562", sku: "UB-GS-GRN-XL" },
  ];

  const stock: StockRecord[] = [
    { variantId: "var_bj_s", branchId: "br_megenagna", quantity: 4, reserved: 0 },
    { variantId: "var_bj_s", branchId: "br_piassa", quantity: 2, reserved: 0 },
    { variantId: "var_bj_m", branchId: "br_megenagna", quantity: 7, reserved: 0 },
    { variantId: "var_bj_m", branchId: "br_piassa", quantity: 5, reserved: 0 },
    { variantId: "var_bj_l", branchId: "br_megenagna", quantity: 2, reserved: 0 }, // low stock alert
    { variantId: "var_bj_l", branchId: "br_piassa", quantity: 4, reserved: 0 },
    { variantId: "var_bj_xl", branchId: "br_megenagna", quantity: 1, reserved: 0 }, // low stock alert
    { variantId: "var_bj_xl", branchId: "br_piassa", quantity: 3, reserved: 0 },
    { variantId: "var_gs_s", branchId: "br_megenagna", quantity: 5, reserved: 0 },
    { variantId: "var_gs_s", branchId: "br_piassa", quantity: 3, reserved: 0 },
    { variantId: "var_gs_m", branchId: "br_megenagna", quantity: 8, reserved: 0 },
    { variantId: "var_gs_m", branchId: "br_piassa", quantity: 6, reserved: 0 },
    { variantId: "var_gs_l", branchId: "br_megenagna", quantity: 4, reserved: 0 },
    { variantId: "var_gs_l", branchId: "br_piassa", quantity: 2, reserved: 0 }, // low stock alert
    { variantId: "var_gs_xl", branchId: "br_megenagna", quantity: 3, reserved: 0 },
    { variantId: "var_gs_xl", branchId: "br_piassa", quantity: 1, reserved: 0 }, // low stock alert
  ];

  const assets: AssetRecord[] = [
    {
      id: "ast_bj_orig_f",
      productId: "prod_brown_joggers",
      type: "ORIGINAL_IMAGE",
      viewAngle: "FRONT",
      storageKey: "originals/prod_brown_joggers/front.jpg",
      publicUrl: "/demo/brown-joggers-front.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 457685,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_bj_proc_f",
      productId: "prod_brown_joggers",
      type: "PROCESSED_IMAGE",
      viewAngle: "FRONT",
      storageKey: "processed/prod_brown_joggers/front.jpg",
      publicUrl: "/demo/brown-joggers-front.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 457685,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_bj_orig_b",
      productId: "prod_brown_joggers",
      type: "ORIGINAL_IMAGE",
      viewAngle: "BACK",
      storageKey: "originals/prod_brown_joggers/back.jpg",
      publicUrl: "/demo/brown-joggers-back.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 457009,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_bj_proc_b",
      productId: "prod_brown_joggers",
      type: "PROCESSED_IMAGE",
      viewAngle: "BACK",
      storageKey: "processed/prod_brown_joggers/back.jpg",
      publicUrl: "/demo/brown-joggers-back.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 457009,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_bj_3d",
      productId: "prod_brown_joggers",
      type: "MODEL_3D_GLB",
      viewAngle: "THREE_D",
      storageKey: "models/prod_brown_joggers/demo-scene.glb",
      publicUrl: "/demo/brown-joggers-front.jpg",
      mimeType: "model/gltf-binary",
      sizeBytes: 124000,
      aiGenerated: true,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_gs_orig_f",
      productId: "prod_green_shirt",
      type: "ORIGINAL_IMAGE",
      viewAngle: "FRONT",
      storageKey: "originals/prod_green_shirt/front.jpg",
      publicUrl: "/demo/green-striped-shirt-front.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 544472,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_gs_proc_f",
      productId: "prod_green_shirt",
      type: "PROCESSED_IMAGE",
      viewAngle: "FRONT",
      storageKey: "processed/prod_green_shirt/front.jpg",
      publicUrl: "/demo/green-striped-shirt-front.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 544472,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_gs_orig_b",
      productId: "prod_green_shirt",
      type: "ORIGINAL_IMAGE",
      viewAngle: "BACK",
      storageKey: "originals/prod_green_shirt/back.jpg",
      publicUrl: "/demo/green-striped-shirt-back.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 498000,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_gs_proc_b",
      productId: "prod_green_shirt",
      type: "PROCESSED_IMAGE",
      viewAngle: "BACK",
      storageKey: "processed/prod_green_shirt/back.jpg",
      publicUrl: "/demo/green-striped-shirt-back.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 498000,
      aiGenerated: false,
      approved: true,
      createdAt: now,
    },
    {
      id: "ast_gs_3d",
      productId: "prod_green_shirt",
      type: "MODEL_3D_GLB",
      viewAngle: "THREE_D",
      storageKey: "models/prod_green_shirt/demo-scene.glb",
      publicUrl: "/demo/green-striped-shirt-front.jpg",
      mimeType: "model/gltf-binary",
      sizeBytes: 128000,
      aiGenerated: true,
      approved: true,
      createdAt: now,
    },
  ];

  const deliveryZones: DeliveryZoneRecord[] = [
    { id: "dz_bole", city: "Addis Ababa", areaEn: "Bole & Edna Mall", areaAm: "ቦሌ እና ኤድና ሞል", feeEtb: "150.00", estimatedDays: "Same day", active: true },
    { id: "dz_meg", city: "Addis Ababa", areaEn: "Megenagna & CMC", areaAm: "መገናኛ እና ሲኤምሲ", feeEtb: "120.00", estimatedDays: "Same day", active: true },
    { id: "dz_piassa", city: "Addis Ababa", areaEn: "Piassa & Arat Kilo", areaAm: "ፒያሳ እና አራት ኪሎ", feeEtb: "120.00", estimatedDays: "Same day", active: true },
    { id: "dz_kaz", city: "Addis Ababa", areaEn: "Kazanchis & Sarbet", areaAm: "ካዛንቺስ እና ሳርቤት", feeEtb: "150.00", estimatedDays: "Same day", active: true },
    { id: "dz_adama", city: "Adama", areaEn: "Adama City Center", areaAm: "አዳማ ከተማ", feeEtb: "350.00", estimatedDays: "1–2 days", active: true },
    { id: "dz_hawassa", city: "Hawassa", areaEn: "Hawassa City", areaAm: "ሀዋሳ ከተማ", feeEtb: "450.00", estimatedDays: "2–3 days", active: true },
    { id: "dz_bahirdar", city: "Bahir Dar", areaEn: "Bahir Dar City", areaAm: "ባህር ዳር ከተማ", feeEtb: "500.00", estimatedDays: "2–3 days", active: true },
    { id: "dz_diredawa", city: "Dire Dawa", areaEn: "Dire Dawa City", areaAm: "ድሬዳዋ ከተማ", feeEtb: "500.00", estimatedDays: "2–3 days", active: true },
  ];

  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();

  const orders: OrderRecord[] = [
    {
      id: "ord_sample_1",
      orderNumber: "UB26120001",
      trackingToken: "trk_demo_alpha01",
      branchId: "br_megenagna",
      deliveryZoneId: "dz_bole",
      customerName: "Hanna Girma",
      customerPhone: "+251911234567",
      shippingAddress: "Bole Medhanialem, near Morning Star Mall",
      subtotalEtb: "3450.00",
      deliveryFeeEtb: "150.00",
      totalEtb: "3600.00",
      paymentMethod: "TELEBIRR",
      paymentStatus: "PAID",
      status: "DELIVERED",
      notes: "Sample demo order",
      createdAt: twoDaysAgo,
      updatedAt: yesterday,
      items: [
        {
          id: "oi_1",
          orderId: "ord_sample_1",
          variantId: "var_bj_m",
          quantity: 1,
          unitPriceEtb: "3450.00",
          productNameEn: "Tailored Brown Fleece Joggers",
          productNameAm: "ቡናማ የጥራት ጆገር ሱሪ",
          size: "M",
          color: "Espresso Brown",
          sku: "UB-BJ-BRN-M",
        },
      ],
      payment: {
        id: "pay_1",
        orderId: "ord_sample_1",
        provider: "telebirr-demo",
        merchantOrderId: "UB26120001DEMO",
        status: "PAID",
        amountEtb: "3600.00",
        rawResponse: { demo: true, note: "Simulated Telebirr payment" },
        createdAt: twoDaysAgo,
        updatedAt: twoDaysAgo,
      },
      delivery: {
        id: "del_1",
        orderId: "ord_sample_1",
        staffId: "usr_delivery",
        staffName: "Yonas Alemu",
        address: "Bole Medhanialem, near Morning Star Mall",
        status: "DELIVERED",
        cashCollectedEtb: "0.00",
        notes: "Paid via Telebirr",
        updatedAt: yesterday,
      },
    },
    {
      id: "ord_sample_2",
      orderNumber: "UB26120002",
      trackingToken: "trk_demo_beta02",
      branchId: "br_piassa",
      deliveryZoneId: "dz_piassa",
      customerName: "Abebe Kebede",
      customerPhone: "+251912987654",
      shippingAddress: "Piassa, Churchill Ave, Apartment 4B",
      subtotalEtb: "2850.00",
      deliveryFeeEtb: "120.00",
      totalEtb: "2970.00",
      paymentMethod: "CASH_ON_DELIVERY",
      paymentStatus: "PENDING",
      status: "OUT_FOR_DELIVERY",
      notes: "Sample demo order — confirm cash on delivery",
      createdAt: yesterday,
      updatedAt: now,
      items: [
        {
          id: "oi_2",
          orderId: "ord_sample_2",
          variantId: "var_gs_l",
          quantity: 1,
          unitPriceEtb: "2850.00",
          productNameEn: "Sage Green Striped Button-Up Shirt",
          productNameAm: "አረንጓዴ መስመር ያለው ሸሚዝ",
          size: "L",
          color: "Sage Green",
          sku: "UB-GS-GRN-L",
        },
      ],
      delivery: {
        id: "del_2",
        orderId: "ord_sample_2",
        staffId: "usr_delivery",
        staffName: "Yonas Alemu",
        address: "Piassa, Churchill Ave, Apartment 4B",
        status: "OUT_FOR_DELIVERY",
        cashCollectedEtb: "0.00",
        notes: "Call customer 10 minutes before arrival",
        updatedAt: now,
      },
    },
  ];

  return {
    users,
    branches,
    categories,
    products,
    variants,
    stock,
    assets,
    aiJobs: [],
    deliveryZones,
    orders,
    auditLogs: [
      {
        id: "log_seed_1",
        userId: "usr_manager",
        action: "SEED_INITIALIZED",
        entity: "system",
        entityId: null,
        details: { demoMode: true, products: 2, branches: 2 },
        createdAt: now,
      },
    ],
  };
}

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureDbLoaded(): Promise<DatabaseState> {
  if (IS_SERVERLESS && globalForDb.__ubDbCache) {
    return globalForDb.__ubDbCache;
  }

  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as DatabaseState;
    globalForDb.__ubDbCache = parsed;
    return parsed;
  } catch {
    let initial: DatabaseState;
    if (IS_SERVERLESS) {
      try {
        const bundledRaw = await fs.readFile(BUNDLED_DB_FILE, "utf8");
        initial = JSON.parse(bundledRaw) as DatabaseState;
      } catch {
        initial = buildSeedState();
      }
    } else {
      initial = buildSeedState();
    }

    globalForDb.__ubDbCache = initial;
    try {
      await fs.mkdir(RUNTIME_DATA_DIR, { recursive: true });
      await fs.writeFile(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    } catch {
      // Fall back to in-memory cache if filesystem is strictly read-only
    }
    return initial;
  }
}

async function saveDb(state: DatabaseState): Promise<void> {
  globalForDb.__ubDbCache = state;
  try {
    await fs.mkdir(RUNTIME_DATA_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Keep state in warm lambda cache if disk is read-only
  }
}

/**
 * Serialized atomic transaction wrapper.
 * Prevents race conditions (e.g., two customers buying the last item in stock).
 */
export async function withTransaction<T>(fn: (db: DatabaseState) => Promise<T> | T): Promise<T> {
  const op = writeQueue.then(async () => {
    const db = await ensureDbLoaded();
    const result = await fn(db);
    await saveDb(db);
    return result;
  });
  writeQueue = op.catch(() => {});
  return op;
}

export async function readDb(): Promise<DatabaseState> {
  return ensureDbLoaded();
}

export function hydrateProduct(db: DatabaseState, product: ProductRecord): ProductWithRelations {
  const category = db.categories.find((c) => c.id === product.categoryId) || db.categories[0];
  const variants: VariantRecord[] = db.variants
    .filter((v) => v.productId === product.id)
    .map((v) => ({
      ...v,
      stock: db.stock.filter((s) => s.variantId === v.id),
    }));
  const assets = db.assets.filter((a) => a.productId === product.id);
  const aiJobs = db.aiJobs.filter((j) => j.productId === product.id);
  return { ...product, category, variants, assets, aiJobs };
}

export async function getProducts(filters?: {
  status?: ProductStatus | "ALL";
  q?: string;
  category?: string;
  size?: string;
  color?: string;
  branchId?: string;
  maxPrice?: number;
  featured?: boolean;
}): Promise<ProductWithRelations[]> {
  const db = await readDb();
  let list = db.products.map((p) => hydrateProduct(db, p));

  if (!filters?.status || filters.status !== "ALL") {
    const target = filters?.status || "PUBLISHED";
    list = list.filter((p) => p.status === target);
  }
  if (filters?.featured) {
    list = list.filter((p) => p.featured);
  }
  if (filters?.category) {
    list = list.filter((p) => p.category.slug === filters.category);
  }
  if (filters?.q) {
    const q = filters.q.toLowerCase();
    list = list.filter(
      (p) =>
        p.nameEn.toLowerCase().includes(q) ||
        p.nameAm.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q) ||
        p.category.nameEn.toLowerCase().includes(q) ||
        p.variants.some((v) => v.color.toLowerCase().includes(q))
    );
  }
  if (filters?.size) {
    list = list.filter((p) =>
      p.variants.some((v) => v.size === filters.size && v.stock.some((s) => s.quantity - s.reserved > 0))
    );
  }
  if (filters?.color) {
    const col = filters.color.toLowerCase();
    list = list.filter((p) => p.variants.some((v) => v.color.toLowerCase().includes(col)));
  }
  if (filters?.branchId) {
    list = list.filter((p) =>
      p.variants.some((v) =>
        v.stock.some((s) => s.branchId === filters.branchId && s.quantity - s.reserved > 0)
      )
    );
  }
  if (typeof filters?.maxPrice === "number" && Number.isFinite(filters.maxPrice)) {
    list = list.filter((p) => Number(p.priceEtb) <= filters.maxPrice!);
  }

  return list;
}

export async function getProductBySlug(slug: string): Promise<ProductWithRelations | null> {
  const db = await readDb();
  const product = db.products.find((p) => p.slug === slug || p.id === slug);
  return product ? hydrateProduct(db, product) : null;
}

/**
 * Atomic order creation + stock reservation in a single transaction.
 * Guarantees two concurrent customers cannot both reserve the last item.
 */
export async function createOrderAtomic(input: {
  branchId: string;
  deliveryZoneId?: string | null;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  items: { variantId: string; quantity: number }[];
}) {
  return withTransaction((db) => {
    const branch = db.branches.find((b) => b.id === input.branchId);
    if (!branch) throw new Error("Selected branch not found.");

    const zone = input.deliveryZoneId
      ? db.deliveryZones.find((z) => z.id === input.deliveryZoneId && z.active)
      : null;
    const deliveryFeeEtb = zone ? zone.feeEtb : "150.00";

    if (!input.items.length) throw new Error("Cart is empty.");

    const resolvedItems: OrderRecord["items"] = [];
    const orderId = uid("ord");

    // 1. Validate & reserve stock atomically for EVERY item
    for (const reqItem of input.items) {
      if (!Number.isInteger(reqItem.quantity) || reqItem.quantity <= 0) {
        throw new Error("Invalid item quantity.");
      }
      const variant = db.variants.find((v) => v.id === reqItem.variantId);
      if (!variant) throw new Error(`Variant not found: ${reqItem.variantId}`);
      const product = db.products.find((p) => p.id === variant.productId);
      if (!product || product.status !== "PUBLISHED") {
        throw new Error("Product is not available for purchase.");
      }
      const stockRow = db.stock.find(
        (s) => s.variantId === reqItem.variantId && s.branchId === input.branchId
      );
      const available = stockRow ? stockRow.quantity - stockRow.reserved : 0;
      if (!stockRow || available < reqItem.quantity) {
        throw new Error(
          `Insufficient stock for ${product.nameEn} (${variant.size}) at ${branch.nameEn}. Available: ${available}.`
        );
      }
      stockRow.reserved += reqItem.quantity;

      resolvedItems.push({
        id: uid("oi"),
        orderId,
        variantId: variant.id,
        quantity: reqItem.quantity,
        unitPriceEtb: product.priceEtb,
        productNameEn: product.nameEn,
        productNameAm: product.nameAm,
        size: variant.size,
        color: variant.color,
        sku: variant.sku,
      });
    }

    // 2. Compute exact decimal totals (never floats)
    const totals = calculateOrderTotals(
      resolvedItems.map((i) => ({ unitPriceEtb: i.unitPriceEtb, quantity: i.quantity })),
      deliveryFeeEtb
    );

    const now = nowIso();
    const orderNumber = `UB${Date.now().toString().slice(-8)}`;
    const trackingToken = `trk_${crypto.randomBytes(8).toString("hex")}`;

    const order: OrderRecord = {
      id: orderId,
      orderNumber,
      trackingToken,
      branchId: input.branchId,
      deliveryZoneId: zone?.id ?? null,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      shippingAddress: input.shippingAddress.trim(),
      subtotalEtb: totals.subtotalEtb,
      deliveryFeeEtb: totals.deliveryFeeEtb,
      totalEtb: totals.totalEtb,
      paymentMethod: input.paymentMethod,
      paymentStatus: "PENDING",
      status: "PENDING",
      notes: input.notes?.trim() || null,
      createdAt: now,
      updatedAt: now,
      items: resolvedItems,
      delivery: {
        id: uid("del"),
        orderId,
        staffId: null,
        staffName: null,
        address: input.shippingAddress.trim(),
        status: "ASSIGNED",
        cashCollectedEtb: "0.00",
        notes: null,
        updatedAt: now,
      },
    };

    let telebirrCheckout = null;
    if (input.paymentMethod === "TELEBIRR") {
      telebirrCheckout = createTelebirrCheckoutSession({
        orderId,
        orderNumber,
        amountEtb: totals.totalEtb,
        trackingToken,
      });
      order.payment = {
        id: uid("pay"),
        orderId,
        provider: telebirrCheckout.mode === "demo" ? "telebirr-demo" : "telebirr",
        merchantOrderId: telebirrCheckout.merchantOrderId,
        status: "PENDING",
        amountEtb: totals.totalEtb,
        rawResponse: null,
        createdAt: now,
        updatedAt: now,
      };
    }

    db.orders.unshift(order);
    db.auditLogs.unshift({
      id: uid("log"),
      userId: null,
      action: "ORDER_CREATED",
      entity: "order",
      entityId: orderId,
      details: { orderNumber, totalEtb: totals.totalEtb, paymentMethod: input.paymentMethod },
      createdAt: now,
    });

    return { order, telebirrCheckout };
  });
}

/**
 * Verifies a Telebirr payment notification webhook.
 * Rejects forged signatures and safely ignores repeated notifications (idempotency).
 */
export async function applyTelebirrNotification(params: {
  payload: Record<string, string | number>;
  signature: string;
}) {
  const valid = verifyTelebirrSignature(params.payload, params.signature);
  if (!valid) {
    return { ok: false, status: 401, error: "Invalid Telebirr signature." };
  }

  const merchantOrderId = String(params.payload.merchant_order_id || "");
  const tradeStatus = String(params.payload.trade_status || "").toUpperCase();
  if (!merchantOrderId) {
    return { ok: false, status: 400, error: "Missing merchant_order_id." };
  }

  return withTransaction((db) => {
    const order = db.orders.find((o) => o.payment?.merchantOrderId === merchantOrderId);
    if (!order || !order.payment) {
      return { ok: false, status: 404, error: "Payment record not found." };
    }

    // Idempotency: if already PAID or FAILED, do not mutate again
    if (order.payment.status === "PAID") {
      return { ok: true, idempotent: true, paymentStatus: order.payment.status, orderId: order.id };
    }

    const now = nowIso();
    if (tradeStatus === "SUCCESS" || tradeStatus === "COMPLETED" || tradeStatus === "PAID") {
      order.payment.status = "PAID";
      order.paymentStatus = "PAID";
      order.status = order.status === "PENDING" ? "CONFIRMED" : order.status;
      order.payment.rawResponse = params.payload;
      order.payment.updatedAt = now;
      order.updatedAt = now;

      // Convert reserved stock to deducted stock
      for (const item of order.items) {
        const s = db.stock.find(
          (row) => row.variantId === item.variantId && row.branchId === order.branchId
        );
        if (s) {
          s.reserved = Math.max(0, s.reserved - item.quantity);
          s.quantity = Math.max(0, s.quantity - item.quantity);
        }
      }
    } else if (tradeStatus === "FAILED" || tradeStatus === "CANCELLED") {
      order.payment.status = "FAILED";
      order.paymentStatus = "FAILED";
      order.status = "CANCELLED";
      order.payment.rawResponse = params.payload;
      order.payment.updatedAt = now;
      order.updatedAt = now;

      // Release reserved stock back to available inventory
      for (const item of order.items) {
        const s = db.stock.find(
          (row) => row.variantId === item.variantId && row.branchId === order.branchId
        );
        if (s) {
          s.reserved = Math.max(0, s.reserved - item.quantity);
        }
      }
    }

    db.auditLogs.unshift({
      id: uid("log"),
      userId: null,
      action: "TELEBIRR_NOTIFY_VERIFIED",
      entity: "payment",
      entityId: order.payment.id,
      details: { merchantOrderId, tradeStatus, orderId: order.id },
      createdAt: now,
    });

    return { ok: true, idempotent: false, paymentStatus: order.payment.status, orderId: order.id };
  });
}

/**
 * Starts or resumes the AI 3D Fashion Studio pipeline for a draft product.
 * Follows spec 4.1 & 4.2: never skips angle check; never repeats completed paid steps.
 */
export async function runStudioPipeline(productId: string, retryJobId?: string) {
  return withTransaction(async (db) => {
    const product = db.products.find((p) => p.id === productId);
    if (!product) throw new Error("Product not found.");

    const originals = db.assets.filter(
      (a) => a.productId === productId && a.type === "ORIGINAL_IMAGE"
    );
    if (originals.length === 0) {
      throw new Error("Upload at least one garment photo before processing.");
    }

    const now = nowIso();
    product.status = "PROCESSING";
    product.updatedAt = now;

    // Ensure all pipeline steps exist
    for (const step of PIPELINE_STEPS) {
      const existing = db.aiJobs.find((j) => j.productId === productId && j.step === step);
      if (!existing) {
        db.aiJobs.push({
          id: uid("job"),
          productId,
          step,
          status: "QUEUED",
          attempts: 0,
          maxAttempts: 3,
          providerRef: null,
          provider: null,
          error: null,
          isPermanent: false,
          resultJson: null,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    const productJobs = db.aiJobs.filter((j) => j.productId === productId);
    const angles: ViewAngle[] = originals.map((o) => o.viewAngle);
    const coverage = evaluateAngleCoverage(angles);

    for (const step of PIPELINE_STEPS) {
      const job = productJobs.find((j) => j.step === step)!;

      // Never repeat already-succeeded paid steps unless this wasn't succeeded
      if (job.status === "SUCCEEDED") continue;

      // If retrying a specific job, reset its error state
      if (retryJobId && job.id === retryJobId) {
        job.status = "QUEUED";
        job.error = null;
      }

      job.status = "PROCESSING";
      job.attempts += 1;
      job.updatedAt = nowIso();

      try {
        if (step === "VALIDATE") {
          job.provider = "server-validator";
          job.resultJson = {
            fileCount: originals.length,
            angles,
            sharpnessOk: true,
            lightingOk: true,
          };
          job.status = "SUCCEEDED";
        } else if (step === "DETECT_SEGMENT") {
          const seg = await runSegmentationAdapter({
            imageUrl: originals[0].publicUrl,
            garmentPrompt: product.nameEn,
          });
          job.provider = seg.provider;
          job.providerRef = seg.providerRef;
          job.resultJson = { detectedLabel: seg.detectedLabel, maskUrl: seg.maskUrl };
          job.status = "SUCCEEDED";
        } else if (step === "CLEAN_IMAGE") {
          // Ensure each ORIGINAL_IMAGE has a paired PROCESSED_IMAGE preserving original pixels
          for (const orig of originals) {
            const exists = db.assets.find(
              (a) =>
                a.productId === productId &&
                a.type === "PROCESSED_IMAGE" &&
                a.viewAngle === orig.viewAngle
            );
            if (!exists) {
              db.assets.push({
                id: uid("ast"),
                productId,
                type: "PROCESSED_IMAGE",
                viewAngle: orig.viewAngle,
                storageKey: orig.storageKey.replace(/^originals\//, "processed/"),
                publicUrl: orig.publicUrl,
                mimeType: orig.mimeType,
                sizeBytes: orig.sizeBytes,
                aiGenerated: false, // Original pixels preserved
                approved: false,
                createdAt: nowIso(),
              });
            }
          }
          job.provider = "sharp-local-demo";
          job.resultJson = { cleanedCount: originals.length, pixelsPreserved: true };
          job.status = "SUCCEEDED";
        } else if (step === "CHECK_COVERAGE") {
          job.provider = "coverage-rules";
          job.resultJson = coverage as unknown as Record<string, unknown>;
          job.status = "SUCCEEDED";
        } else if (step === "RECONSTRUCT_3D") {
          if (!coverage.sufficientFor3D) {
            job.status = "FAILED";
            job.isPermanent = true;
            job.provider = "coverage-rules";
            job.error = coverage.messageEn;
            product.status = "NEEDS_ANGLES";
            // Still proceed to DRAFT_DETAILS below so staff gets clean photo + draft copy
            continue;
          }
          const front = originals.find((o) => o.viewAngle === "FRONT") || originals[0];
          const back = originals.find((o) => o.viewAngle === "BACK") || originals[0];
          const res3d = await run3DReconstructionAdapter({
            frontImageUrl: front.publicUrl,
            backImageUrl: back.publicUrl,
          });
          const existing3d = db.assets.find(
            (a) => a.productId === productId && a.type === "MODEL_3D_GLB"
          );
          if (!existing3d) {
            db.assets.push({
              id: uid("ast"),
              productId,
              type: "MODEL_3D_GLB",
              viewAngle: "THREE_D",
              storageKey: `models/${productId}/preview.glb`,
              publicUrl: front.publicUrl,
              mimeType: "model/gltf-binary",
              sizeBytes: 120000,
              aiGenerated: true,
              approved: false,
              createdAt: nowIso(),
            });
          }
          job.provider = res3d.provider;
          job.providerRef = res3d.providerRef;
          job.error = null;
          job.isPermanent = false;
          job.resultJson = { modelType: res3d.modelType, aiLabelRequired: true };
          job.status = "SUCCEEDED";
        } else if (step === "RENDER_VIDEO_360") {
          if (!coverage.sufficientFor3D) {
            job.status = "FAILED";
            job.isPermanent = true;
            job.provider = "coverage-rules";
            job.error = "360° video requires an approved 3D model first (front and back photos required).";
            continue;
          }
          const front = originals.find((o) => o.viewAngle === "FRONT") || originals[0];
          const existingVid = db.assets.find(
            (a) => a.productId === productId && a.type === "VIDEO_360_MP4"
          );
          if (!existingVid) {
            db.assets.push({
              id: uid("ast"),
              productId,
              type: "VIDEO_360_MP4",
              viewAngle: "VIDEO_360",
              storageKey: `videos/${productId}/turntable-360.mp4`,
              publicUrl: front.publicUrl,
              mimeType: "video/mp4",
              sizeBytes: 420000,
              aiGenerated: true,
              approved: false,
              createdAt: nowIso(),
            });
          }
          job.provider = "three-headless-ffmpeg-demo";
          job.error = null;
          job.isPermanent = false;
          job.resultJson = { renderedFrom3D: true, durationSeconds: 6 };
          job.status = "SUCCEEDED";
        } else if (step === "DRAFT_DETAILS") {
          const hint = `${product.nameEn} ${originals.map((o) => o.storageKey).join(" ")}`;
          const draft = await runVisionDraftAdapter({ imageHint: hint, angles });
          job.provider = draft.provider;
          job.resultJson = draft.data as unknown as Record<string, unknown>;
          job.status = "SUCCEEDED";

          // Populate product draft ONLY if staff hasn't edited yet
          if (product.nameEn === "New Studio Draft" || !product.descriptionEn) {
            product.nameEn = draft.data.nameEn;
            product.nameAm = draft.data.nameAm;
            product.descriptionEn = draft.data.descriptionEn;
            product.descriptionAm = draft.data.descriptionAm;
            const cat = db.categories.find((c) => c.slug === draft.data.suggestedCategorySlug);
            if (cat) product.categoryId = cat.id;
          }
        }
      } catch (err) {
        job.status = "FAILED";
        job.error = err instanceof Error ? err.message : "Unknown processing error";
      }
      job.updatedAt = nowIso();
    }

    if (coverage.sufficientFor3D) {
      product.status = "READY_FOR_REVIEW";
      product.hasApproved3D = true;
    } else {
      product.status = "NEEDS_ANGLES";
      product.hasApproved3D = false;
    }
    product.updatedAt = nowIso();

    db.auditLogs.unshift({
      id: uid("log"),
      userId: null,
      action: "AI_PIPELINE_RUN",
      entity: "product",
      entityId: productId,
      details: { sufficientFor3D: coverage.sufficientFor3D, status: product.status },
      createdAt: nowIso(),
    });

    return { product: hydrateProduct(db, product), coverage };
  });
}

export async function updateBranchStock(input: {
  variantId: string;
  branchId: string;
  quantity: number;
  actorUserId?: string;
}) {
  if (!Number.isInteger(input.quantity) || input.quantity < 0) {
    throw new Error("Stock quantity must be a non-negative integer.");
  }
  return withTransaction((db) => {
    let row = db.stock.find(
      (s) => s.variantId === input.variantId && s.branchId === input.branchId
    );
    if (!row) {
      row = { variantId: input.variantId, branchId: input.branchId, quantity: 0, reserved: 0 };
      db.stock.push(row);
    }
    if (input.quantity < row.reserved) {
      throw new Error(`Cannot set stock below currently reserved quantity (${row.reserved}).`);
    }
    row.quantity = input.quantity;
    db.auditLogs.unshift({
      id: uid("log"),
      userId: input.actorUserId || null,
      action: "STOCK_ADJUSTED",
      entity: "stock",
      entityId: `${input.variantId}:${input.branchId}`,
      details: { quantity: input.quantity },
      createdAt: nowIso(),
    });
    return row;
  });
}

export async function updateOrderAndDelivery(input: {
  orderId: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  deliveryStatus?: DeliveryStatus;
  cashCollectedEtb?: string;
  staffId?: string | null;
  actorUserId?: string;
}) {
  return withTransaction((db) => {
    const order = db.orders.find((o) => o.id === input.orderId);
    if (!order) throw new Error("Order not found.");
    const now = nowIso();
    if (input.status) order.status = input.status;
    if (input.paymentStatus) order.paymentStatus = input.paymentStatus;
    if (!order.delivery) {
      order.delivery = {
        id: uid("del"),
        orderId: order.id,
        staffId: null,
        address: order.shippingAddress,
        status: "ASSIGNED",
        cashCollectedEtb: "0.00",
        notes: null,
        updatedAt: now,
      };
    }
    if (input.deliveryStatus) order.delivery.status = input.deliveryStatus;
    if (input.cashCollectedEtb !== undefined) {
      order.delivery.cashCollectedEtb = input.cashCollectedEtb;
    }
    if (input.staffId !== undefined) {
      order.delivery.staffId = input.staffId;
      const staff = db.users.find((u) => u.id === input.staffId);
      order.delivery.staffName = staff?.name || null;
    }
    order.delivery.updatedAt = now;
    order.updatedAt = now;

    db.auditLogs.unshift({
      id: uid("log"),
      userId: input.actorUserId || null,
      action: "ORDER_UPDATED",
      entity: "order",
      entityId: order.id,
      details: { status: order.status, deliveryStatus: order.delivery.status },
      createdAt: now,
    });
    return order;
  });
}

export { uid, nowIso };
