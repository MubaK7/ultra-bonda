export type Role =
  | "CUSTOMER"
  | "STUDIO_STAFF"
  | "BRANCH_STAFF"
  | "DELIVERY_STAFF"
  | "MANAGER";

export type ProductStatus =
  | "DRAFT"
  | "PROCESSING"
  | "NEEDS_ANGLES"
  | "READY_FOR_REVIEW"
  | "PUBLISHED"
  | "ARCHIVED";

export type AssetType =
  | "ORIGINAL_IMAGE"
  | "PROCESSED_IMAGE"
  | "MASK_IMAGE"
  | "MODEL_3D_GLB"
  | "VIDEO_360_MP4"
  | "VIDEO_POSTER";

export type ViewAngle = "FRONT" | "BACK" | "SIDE" | "DETAIL" | "THREE_D" | "VIDEO_360";

export type JobStep =
  | "VALIDATE"
  | "DETECT_SEGMENT"
  | "CLEAN_IMAGE"
  | "CHECK_COVERAGE"
  | "RECONSTRUCT_3D"
  | "RENDER_VIDEO_360"
  | "DRAFT_DETAILS";

export type JobStatus = "QUEUED" | "PROCESSING" | "SUCCEEDED" | "FAILED";

export type PaymentMethod = "TELEBIRR" | "CASH_ON_DELIVERY";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PACKED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export type DeliveryStatus =
  | "ASSIGNED"
  | "PICKED_UP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "FAILED"
  | "RETURNED";

export type Locale = "en" | "am";

export interface BranchRecord {
  id: string;
  slug: string;
  nameEn: string;
  nameAm: string;
  addressEn: string;
  addressAm: string;
  phone: string;
  hoursEn: string;
  hoursAm: string;
  latitude: number | null;
  longitude: number | null;
  verified: boolean;
}

export interface CategoryRecord {
  id: string;
  slug: string;
  nameEn: string;
  nameAm: string;
}

export interface AssetRecord {
  id: string;
  productId: string;
  type: AssetType;
  viewAngle: ViewAngle;
  storageKey: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
  aiGenerated: boolean;
  approved: boolean;
  createdAt: string;
}

export interface StockRecord {
  variantId: string;
  branchId: string;
  quantity: number;
  reserved: number;
}

export interface VariantRecord {
  id: string;
  productId: string;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  stock: StockRecord[];
}

export interface AiJobRecord {
  id: string;
  productId: string;
  step: JobStep;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  providerRef: string | null;
  provider: string | null;
  error: string | null;
  isPermanent: boolean;
  resultJson: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRecord {
  id: string;
  slug: string;
  categoryId: string;
  nameEn: string;
  nameAm: string;
  descriptionEn: string;
  descriptionAm: string;
  fabric: string | null;
  brand: string | null;
  measurements: string | null;
  careNotes: string | null;
  priceEtb: string; // Decimal string — never float
  compareAtEtb: string | null;
  status: ProductStatus;
  featured: boolean;
  isNewArrival: boolean;
  isDemoData: boolean;
  hasApproved3D: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductWithRelations extends ProductRecord {
  category: CategoryRecord;
  variants: VariantRecord[];
  assets: AssetRecord[];
  aiJobs?: AiJobRecord[];
}

export interface DeliveryZoneRecord {
  id: string;
  city: string;
  areaEn: string;
  areaAm: string;
  feeEtb: string;
  estimatedDays: string;
  active: boolean;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  variantId: string;
  quantity: number;
  unitPriceEtb: string;
  productNameEn?: string;
  productNameAm?: string;
  size?: string;
  color?: string;
  sku?: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  provider: string;
  merchantOrderId: string;
  status: PaymentStatus;
  amountEtb: string;
  rawResponse: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryRecord {
  id: string;
  orderId: string;
  staffId: string | null;
  staffName?: string | null;
  address: string;
  status: DeliveryStatus;
  cashCollectedEtb: string;
  notes: string | null;
  updatedAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  trackingToken: string;
  branchId: string;
  deliveryZoneId: string | null;
  customerName: string;
  customerPhone: string;
  shippingAddress: string;
  subtotalEtb: string;
  deliveryFeeEtb: string;
  totalEtb: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
  payment?: PaymentRecord | null;
  delivery?: DeliveryRecord | null;
}

export interface UserRecord {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  role: Role;
  branchId: string | null;
}

export interface AuditLogRecord {
  id: string;
  userId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: Role;
  branchId: string | null;
}
