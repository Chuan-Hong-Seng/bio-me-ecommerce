"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { promo } from "@/lib/store-config";

/** Dismissible campaign strip above the header. */
export function PromoBar() {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  return (
    <div className="relative overflow-hidden bg-[linear-gradient(90deg,var(--color-tint-berry),var(--color-petal)_45%,var(--color-tint-peach))]">
      <div className="relative mx-auto flex h-[64px] max-w-[1440px] items-center justify-center gap-4 px-12 md:h-[120px] md:justify-between md:px-0 md:pr-16">
        <div className="relative hidden h-full w-[260px] shrink-0 md:block">
          <Image src={promo.left} alt="" fill sizes="260px" className="object-cover [mask-image:linear-gradient(90deg,#000_70%,transparent)]" />
        </div>
        <Link href={promo.cta.href} className="flex flex-col items-center text-center">
          <span className="hidden text-xs font-bold tracking-[0.14em] text-berry md:block">{promo.eyebrow}</span>
          <span className="font-display text-lg font-extrabold tracking-[-0.02em] text-wine md:text-[34px] md:leading-tight">{promo.title}</span>
          <span className="text-[10px] font-semibold tracking-[0.12em] text-ink-soft md:text-xs">{promo.sub}</span>
        </Link>
        <div className="relative hidden h-full w-[220px] shrink-0 lg:block">
          <Image src={promo.right} alt="" fill sizes="220px" className="object-cover [mask-image:linear-gradient(270deg,#000_70%,transparent)]" />
        </div>
        <Link
          href={promo.cta.href}
          className="press hidden h-12 shrink-0 items-center gap-2.5 rounded-pill bg-wine px-6 text-sm font-bold tracking-wide text-white hover:bg-wine-deep md:inline-flex"
        >
          {promo.cta.label.toUpperCase()} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close promotion"
        className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-wine hover:bg-white/50 md:right-4"
      >
        <X className="h-5 w-5" strokeWidth={2.4} aria-hidden />
      </button>
    </div>
  );
}
