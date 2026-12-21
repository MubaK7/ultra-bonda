"use client";

import React, { useState } from "react";

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "Original Upload",
  afterLabel = "Cleaned Studio Output",
}: BeforeAfterSliderProps) {
  const [pos, setPos] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-ink/15 bg-[#EFE8DA] select-none">
        {/* After image (base) */}
        <img
          src={afterUrl}
          alt={afterLabel}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Before image (clipped) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt={beforeLabel}
            className="h-full w-full object-cover filter brightness-95 contrast-95 saturate-90"
          />
        </div>

        {/* Labels */}
        <span className="absolute top-3 left-3 rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cream">
          {beforeLabel}
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-burgundy/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cream">
          {afterLabel}
        </span>

        {/* Divider line */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-cream shadow-lg"
          style={{ left: `${pos}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-burgundy text-cream text-xs font-semibold shadow-md border-2 border-cream">
            ⇄
          </div>
        </div>
      </div>

      <input
        type="range"
        min={5}
        max={95}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Before and after comparison slider"
        className="w-full accent-burgundy"
      />
    </div>
  );
}
