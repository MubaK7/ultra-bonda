"use client";

import React, { useEffect, useState } from "react";
import { Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import { BranchRecord } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { t } from "@/lib/i18n";

export default function StoresPage() {
  const { locale } = useApp();
  const copy = t(locale);
  const [branches, setBranches] = useState<BranchRecord[]>([]);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => setBranches(d.branches || []))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-burgundy">Ultra Bonda</p>
        <h1 className="font-display text-4xl sm:text-5xl text-ink">{copy.sections.branchesTitle}</h1>
        <p className="text-sm text-ink-muted">{copy.sections.branchesSub}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {branches.map((branch) => (
          <div key={branch.id} className="ub-card p-8 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-2xl text-ink">
                  {locale === "am" ? branch.nameAm : branch.nameEn}
                </h2>
                {branch.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-900/10 px-2.5 py-1 text-[10px] font-semibold uppercase text-emerald-900">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
              </div>

              <div className="space-y-2.5 text-sm text-ink/85">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 mt-0.5 text-burgundy shrink-0" />
                  <span>{locale === "am" ? branch.addressAm : branch.addressEn}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-burgundy shrink-0" />
                  <span>{locale === "am" ? branch.hoursAm : branch.hoursEn}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-burgundy shrink-0" />
                  <span>{branch.phone}</span>
                </p>
              </div>
            </div>

            {branch.verified && branch.latitude !== null && branch.longitude !== null ? (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${branch.latitude},${branch.longitude}`}
                target="_blank"
                rel="noreferrer"
                className="ub-btn-primary text-xs py-3"
              >
                {copy.branches.directions}
              </a>
            ) : (
              <div className="rounded-xl border border-ink/10 bg-cream px-4 py-3 text-xs text-ink-muted">
                {copy.branches.pendingVerification}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
