"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  LogOut,
  MapPin,
  PackageCheck,
  Sparkles,
} from "lucide-react";
import {
  BranchRecord,
  CategoryRecord,
  OrderRecord,
  OrderStatus,
  ProductWithRelations,
  SessionUser,
} from "@/lib/types";
import { formatEtbDisplay } from "@/lib/pricing";
import { AiStudioPanel } from "@/components/AiStudioPanel";

type TabKey = "studio" | "inventory" | "orders" | "analytics" | "branches";

interface AnalyticsData {
  totalOrders: number;
  totalRevenueEtb: string;
  byBranch: { branchId: string; name: string; revenueEtb: string }[];
  byPayment: { method: string; revenueEtb: string }[];
  byProduct: { name: string; qty: number; revenueEtb: string }[];
  bySize: { size: string; qty: number }[];
  byDay: { date: string; revenueEtb: string }[];
  lowStockAlerts: {
    variantId: string;
    sku: string;
    productName: string;
    size: string;
    branchName: string;
    available: number;
  }[];
}

export default function StaffDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [providers, setProviders] = useState<Record<string, string | boolean> | null>(null);
  const [tab, setTab] = useState<TabKey>("studio");
  const [products, setProducts] = useState<ProductWithRelations[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const loadAll = async () => {
    const meRes = await fetch("/api/auth/me");
    const meData = await meRes.json();
    if (!meData.user) {
      router.replace("/staff/login");
      return;
    }
    setUser(meData.user);
    setProviders(meData.providers);

    const [pRes, oRes, aRes] = await Promise.all([
      fetch("/api/products?status=ALL"),
      fetch("/api/admin/orders"),
      fetch("/api/admin/analytics"),
    ]);

    if (pRes.ok) {
      const pd = await pRes.json();
      setProducts(pd.products || []);
      setCategories(pd.categories || []);
      setBranches(pd.branches || []);
    }
    if (oRes.ok) {
      const od = await oRes.json();
      setOrders(od.orders || []);
    }
    if (aRes.ok) {
      setAnalytics(await aRes.json());
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/staff/login");
  };

  const adjustStock = async (variantId: string, branchId: string, quantity: number) => {
    const res = await fetch("/api/admin/stock", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, branchId, quantity }),
    });
    if (res.ok) {
      notify("Stock updated.");
      void loadAll();
    } else {
      const d = await res.json();
      notify(d.error || "Stock update failed.");
    }
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status }),
    });
    if (res.ok) {
      notify(`Order updated to ${status}`);
      void loadAll();
    }
  };

  const saveBranch = async (branch: BranchRecord) => {
    const res = await fetch("/api/admin/branches", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(branch),
    });
    const d = await res.json();
    if (res.ok) {
      notify(`Saved ${branch.nameEn}`);
      void loadAll();
    } else {
      notify(d.error || "Could not save branch.");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-ink-muted">
        Loading Ultra Bonda Staff Studio...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-ink/10 pb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-burgundy">
            Staff Dashboard · {user?.role.replaceAll("_", " ")}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-ink">
            Welcome, {user?.name}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {toast && (
            <span className="rounded-full bg-emerald-900/10 px-3.5 py-1.5 text-xs font-medium text-emerald-900">
              {toast}
            </span>
          )}
          <button type="button" onClick={handleLogout} className="ub-btn-outline text-xs py-2 px-4">
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "studio", label: "AI 3D Studio", icon: Sparkles },
          { key: "inventory", label: "Inventory & Pricing", icon: Boxes },
          { key: "orders", label: "Orders & Deliveries", icon: PackageCheck },
          { key: "analytics", label: "Analytics", icon: BarChart3 },
          { key: "branches", label: "Branches & Providers", icon: MapPin },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as TabKey)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === item.key
                ? "bg-burgundy text-cream"
                : "border border-ink/15 bg-cream-soft text-ink hover:border-burgundy"
            }`}
          >
            <item.icon className="w-3.5 h-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "studio" && (
        <AiStudioPanel categories={categories} onPublished={() => void loadAll()} />
      )}

      {tab === "inventory" && (
        <div className="space-y-4">
          {products.map((p) => (
            <div key={p.id} className="ub-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl text-ink">{p.nameEn}</h3>
                  <p className="text-xs text-ink-muted">
                    Status: <strong>{p.status}</strong> · Price:{" "}
                    <strong>{formatEtbDisplay(p.priceEtb)}</strong> ·{" "}
                    {p.hasApproved3D ? "3D Approved" : "Photos Only"}
                  </p>
                </div>
                {p.isDemoData && (
                  <span className="rounded-full bg-amber-900/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-amber-950 self-start">
                    Demo Data
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-ink-muted uppercase border-b border-ink/10">
                    <tr>
                      <th className="py-2 pr-4">SKU</th>
                      <th className="py-2 pr-4">Size</th>
                      <th className="py-2 pr-4">Color</th>
                      {branches.map((br) => (
                        <th key={br.id} className="py-2 pr-4">
                          {br.nameEn}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/5">
                    {p.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 pr-4 font-mono">{v.sku}</td>
                        <td className="py-2 pr-4 font-medium">{v.size}</td>
                        <td className="py-2 pr-4">{v.color}</td>
                        {branches.map((br) => {
                          const st = v.stock.find((s) => s.branchId === br.id);
                          const qty = st?.quantity ?? 0;
                          const reserved = st?.reserved ?? 0;
                          return (
                            <td key={br.id} className="py-2 pr-4">
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={reserved}
                                  defaultValue={qty}
                                  onBlur={(e) => {
                                    const next = Number(e.target.value);
                                    if (next !== qty) void adjustStock(v.id, br.id, next);
                                  }}
                                  className="w-16 rounded-lg border border-ink/15 bg-white px-2 py-1 text-xs"
                                />
                                {qty - reserved <= 2 && (
                                  <span className="text-[10px] font-semibold text-amber-800">
                                    Low
                                  </span>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="ub-card p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-display text-lg text-ink">
                    #{ord.orderNumber} — {ord.customerName}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {ord.customerPhone} · {ord.shippingAddress}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-burgundy">
                    {formatEtbDisplay(ord.totalEtb)}
                  </span>
                  <span className="rounded-full bg-ink/10 px-2.5 py-0.5 text-[10px] font-semibold">
                    {ord.paymentMethod} · {ord.paymentStatus}
                  </span>
                  <select
                    value={ord.status}
                    onChange={(e) => updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                    className="rounded-lg border border-ink/15 bg-white px-2.5 py-1 text-xs"
                  >
                    {["PENDING", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED"].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s.replaceAll("_", " ")}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
              <div className="text-xs text-ink-muted">
                Items:{" "}
                {ord.items
                  .map((i) => `${i.quantity}× ${i.productNameEn || i.sku} (${i.size})`)
                  .join(", ")}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "analytics" && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="ub-card p-5">
              <p className="text-xs uppercase tracking-wider text-ink-muted">Total Revenue</p>
              <p className="font-display text-3xl text-burgundy mt-1">
                {formatEtbDisplay(analytics.totalRevenueEtb)}
              </p>
            </div>
            <div className="ub-card p-5">
              <p className="text-xs uppercase tracking-wider text-ink-muted">Orders</p>
              <p className="font-display text-3xl text-ink mt-1">{analytics.totalOrders}</p>
            </div>
            <div className="ub-card p-5">
              <p className="text-xs uppercase tracking-wider text-ink-muted">Low-Stock Alerts</p>
              <p className="font-display text-3xl text-amber-800 mt-1">
                {analytics.lowStockAlerts.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="ub-card p-5 space-y-3">
              <h3 className="font-display text-lg text-ink">Sales by Branch</h3>
              {analytics.byBranch.map((b) => (
                <div key={b.branchId} className="flex justify-between text-sm">
                  <span>{b.name}</span>
                  <span className="font-semibold">{formatEtbDisplay(b.revenueEtb)}</span>
                </div>
              ))}
            </div>
            <div className="ub-card p-5 space-y-3">
              <h3 className="font-display text-lg text-ink">Sales by Payment Method</h3>
              {analytics.byPayment.map((p) => (
                <div key={p.method} className="flex justify-between text-sm">
                  <span>{p.method}</span>
                  <span className="font-semibold">{formatEtbDisplay(p.revenueEtb)}</span>
                </div>
              ))}
            </div>
          </div>

          {analytics.lowStockAlerts.length > 0 && (
            <div className="ub-card p-5 space-y-3 border-amber-700/30">
              <h3 className="font-display text-lg text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Low-Stock Alerts (≤ 2 remaining)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {analytics.lowStockAlerts.map((a) => (
                  <div
                    key={`${a.variantId}-${a.branchName}`}
                    className="rounded-lg bg-amber-50 border border-amber-700/20 px-3 py-2 flex justify-between"
                  >
                    <span>
                      {a.productName} ({a.size}) · {a.branchName}
                    </span>
                    <strong className="text-amber-900">{a.available} left</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "branches" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {branches.map((br) => (
              <BranchEditorCard key={br.id} branch={br} onSave={saveBranch} />
            ))}
          </div>

          {providers && (
            <div className="ub-card p-6 space-y-3">
              <h3 className="font-display text-xl text-ink">Configured AI & Payment Providers</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {Object.entries(providers).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-white/70 border border-ink/10 p-3">
                    <p className="uppercase tracking-wider text-ink-muted">{k}</p>
                    <p className="font-semibold text-ink mt-1">{String(v)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BranchEditorCard({
  branch,
  onSave,
}: {
  branch: BranchRecord;
  onSave: (b: BranchRecord) => Promise<void>;
}) {
  const [form, setForm] = useState(branch);

  return (
    <div className="ub-card p-6 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl text-ink">{branch.nameEn}</h3>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
            form.verified ? "bg-emerald-900/10 text-emerald-900" : "bg-amber-900/10 text-amber-900"
          }`}
        >
          {form.verified ? "Verified" : "Pending Pin"}
        </span>
      </div>
      <div>
        <label className="text-[11px] text-ink-muted block mb-1">Address (English)</label>
        <input
          value={form.addressEn}
          onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
          className="ub-input"
        />
      </div>
      <div>
        <label className="text-[11px] text-ink-muted block mb-1">Address (Amharic)</label>
        <input
          value={form.addressAm}
          onChange={(e) => setForm({ ...form, addressAm: e.target.value })}
          className="ub-input"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] text-ink-muted block mb-1">Latitude</label>
          <input
            type="number"
            step="0.000001"
            value={form.latitude ?? ""}
            onChange={(e) =>
              setForm({ ...form, latitude: e.target.value ? Number(e.target.value) : null })
            }
            placeholder="9.0204"
            className="ub-input"
          />
        </div>
        <div>
          <label className="text-[11px] text-ink-muted block mb-1">Longitude</label>
          <input
            type="number"
            step="0.000001"
            value={form.longitude ?? ""}
            onChange={(e) =>
              setForm({ ...form, longitude: e.target.value ? Number(e.target.value) : null })
            }
            placeholder="38.8012"
            className="ub-input"
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs font-medium text-ink">
        <input
          type="checkbox"
          checked={form.verified}
          onChange={(e) => setForm({ ...form, verified: e.target.checked })}
          className="accent-burgundy"
        />
        Mark location verified (enables map directions button)
      </label>
      <button type="button" onClick={() => void onSave(form)} className="ub-btn-primary text-xs py-2.5">
        Save Branch
      </button>
    </div>
  );
}
