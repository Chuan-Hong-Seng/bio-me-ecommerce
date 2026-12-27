"use client";

import { useCartLines, usePromoCode } from "@/lib/cart";
import { deliveryFor } from "@/lib/delivery-rules";
import type { Product } from "@/lib/products";
import { checkCode, parsePromo, pricing, todaySG } from "@/lib/promotions";
import { useCatalog } from "./catalog-provider";

/** Cart lines with prices, and the totals shown in the cart page and the cart drawer. */
export function useCartSummary() {
  const lines = useCartLines();
  const { getProduct, delivery, today } = useCatalog();
  const appliedPromo = parsePromo(usePromoCode());
  const rows = Object.entries(lines)
    .map(([slug, qty]) => ({ product: getProduct(slug), qty }))
    .filter((r): r is { product: Product; qty: number } => !!r.product)
    .map((r) => ({ ...r, ...pricing(r.product, today) }));

  const count = rows.reduce((a, r) => a + r.qty, 0);
  const priced = rows.every((r) => r.regular !== null);
  const regularTotal = priced ? rows.reduce((a, r) => a + (r.regular ?? 0) * r.qty, 0) : null;
  const subtotal = priced ? rows.reduce((a, r) => a + (r.current ?? 0) * r.qty, 0) : null;
  const saleSavings = regularTotal !== null && subtotal !== null ? regularTotal - subtotal : null;
  const hasSale = rows.some((r) => r.onSale);

  const code = appliedPromo ? checkCode(appliedPromo, subtotal, todaySG()) : null;
  const codeDiscount = code?.ok ? code.discount : null;
  const afterDiscount = subtotal === null ? null : Math.max(0, subtotal - (codeDiscount ?? 0));
  const deliveryFee = afterDiscount === null ? null : deliveryFor(afterDiscount, delivery);
  const total = afterDiscount === null || deliveryFee === null ? null : afterDiscount + deliveryFee;
  /** How much more to spend for free delivery; null when free delivery is off or already reached. */
  const toFreeDelivery =
    afterDiscount !== null && delivery.fee > 0 && delivery.freeOver !== null && afterDiscount < delivery.freeOver ? delivery.freeOver - afterDiscount : null;

  /** True when Admin delivers overseas too: the fee above is Singapore's, other countries see theirs at checkout. */
  const overseas = Object.keys(delivery.overseas).length > 0;

  return { overseas, rows, count, regularTotal, subtotal, saleSavings, hasSale, code, codeDiscount, afterDiscount, deliveryFee, total, toFreeDelivery, delivery };
}
