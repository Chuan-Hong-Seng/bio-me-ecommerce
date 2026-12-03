"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { promo } from "@/lib/store-config";

/** Slim brand strip above the header: the brand promise, scrolling slowly. */
export function PromoBar() {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  const items = promo.marquee;
  // Two copies side by side so the loop is seamless.
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <span key={t} className="flex items-center gap-6 pr-6 font-display text-[11px] font-medium tracking-[0.22em] md:text-xs">
          {t.toUpperCase()}
          <BrandMark className="w-4 text-highlight" />
        </span>
      ))}
    </div>
  );

  return (
    <div className="relative bg-wine text-white/90">
      <Link href={promo.cta.href} className="group flex h-10 items-center overflow-hidden pr-12" aria-label={`${promo.title} ${promo.cta.label}`}>
        <div className="flex animate-[marquee_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {row(false)}
          {row(true)}
          {row(true)}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close promotion"
        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-wine text-white/80 hover:text-white md:right-3"
      >
        <X className="h-4 w-4" strokeWidth={2.2} aria-hidden />
      </button>
    </div>
  );
}
