"use client";

import type { Product } from "@/lib/products";
import { pricing } from "@/lib/promotions";
import { formatPrice } from "@/lib/store-config";
import { useSaleToday } from "./catalog-provider";

/** Current price, with the regular price struck through and "% off" when on sale. */
export function PriceTag({ product, size = "card" }: { product: Product; size?: "card" | "page" }) {
  const today = useSaleToday();
  const { regular, current, sale } = pricing(product, today);
  const big = size === "page";
  return (
    <span className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-display font-medium ${big ? "text-xl md:text-[22px]" : "text-sm sm:text-lg"}`}>
      {sale && <span className={`font-medium text-danger max-sm:in-[.shop-grid]:hidden ${big ? "text-sm md:text-base" : "text-xs sm:text-base"}`}>{sale.percentOff}% off</span>}
      <span className={big ? "font-semibold text-wine" : "text-wine"}>{formatPrice(current)}</span>
      {sale && regular !== null && <s className={`font-medium text-faint ${big ? "text-sm" : "text-xs sm:text-sm"}`}>{formatPrice(regular)}</s>}
    </span>
  );
}
