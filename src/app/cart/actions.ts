"use server";

import { findPromoForCart } from "@/lib/promo-data";

/** Looks up a promo code typed in the cart. */
export async function lookupPromoCode(code: string) {
  return findPromoForCart(String(code ?? "").slice(0, 40));
}
