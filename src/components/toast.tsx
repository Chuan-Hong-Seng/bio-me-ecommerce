"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useToast } from "@/lib/cart";

export function Toast() {
  const t = useToast();
  if (!t) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex max-md:[html[data-sticky-buy]_&]:bottom-28 justify-center px-4">
      <div
        key={t.id}
        role="status"
        className="animate-pop-in pointer-events-auto flex items-center gap-3 rounded-full bg-wine py-2.5 pl-3 pr-2.5 text-sm text-white shadow-lift"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
        </span>
        {t.text}
        {t.href && (
          <Link href={t.href} className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-wine">
            {t.href === "/cart" ? "View cart" : "View wishlist"}
          </Link>
        )}
      </div>
    </div>
  );
}
