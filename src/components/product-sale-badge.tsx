"use client";

import { Tag } from "lucide-react";
import type { Product } from "@/lib/products";
import { formatDay, getSale } from "@/lib/promotions";
import { useSaleToday } from "./catalog-provider";

/** Sale name and end date on the product page. Hidden once the end date has passed. */
export function ProductSaleBadge({ product }: { product: Product }) {
  const sale = getSale(product, useSaleToday());
  if (!sale) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-pill border border-wine/15 bg-sun px-3 py-1 font-display text-[11px] font-medium tracking-[0.06em] text-wine">
      <Tag className="h-3.5 w-3.5" aria-hidden />
      {(sale.label ?? "Sale").toUpperCase()}
      {sale.endsOn && ` · ENDS ${formatDay(sale.endsOn).toUpperCase()}`}
    </span>
  );
}
