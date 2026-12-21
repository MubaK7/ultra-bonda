"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Sparkles } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Manager (Full Access)", email: "manager@ultrabonda.et" },
  { label: "Studio Staff (AI 3D Studio)", email: "studio@ultrabonda.et" },
  { label: "Branch Staff (Inventory)", email: "branch@ultrabonda.et" },
  { label: "Delivery Staff (Deliveries)", email: "delivery@ultrabonda.et" },
];

export default function StaffLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("manager@ultrabonda.et");
  const [password, setPassword] = useState("ultrabonda2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      router.push("/staff");
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6 space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-burgundy text-cream">
          <Sparkles className="w-5 h-5" />
        </div>
        <h1 className="font-display text-3xl text-ink">Staff & Studio Login</h1>
        <p className="text-sm text-ink-muted">
          Role-protected access to the AI 3D Fashion Studio, inventory, orders, and analytics.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="ub-card p-6 space-y-4">
        <div>
          <label className="text-xs font-medium text-ink-muted block mb-1.5">
            Email or Phone
          </label>
          <input
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="ub-input"
            placeholder="manager@ultrabonda.et"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-ink-muted block mb-1.5">Password</label>
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="ub-input"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-red-900/10 border border-red-900/20 px-4 py-2.5 text-xs text-red-900">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className="ub-btn-primary w-full">
          <Lock className="w-4 h-4" />
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="ub-card p-4 space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Demo Accounts (password: <code>ultrabonda2026</code>)
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setIdentifier(acc.email);
                setPassword("ultrabonda2026");
              }}
              className="flex items-center justify-between rounded-lg border border-ink/10 bg-white/60 px-3 py-2 text-xs hover:border-burgundy hover:text-burgundy transition"
            >
              <span className="font-medium">{acc.label}</span>
              <span className="text-ink-muted">{acc.email}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
