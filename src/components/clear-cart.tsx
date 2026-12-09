"use client";

import { useEffect } from "react";
import { cartActions, setPromoCode } from "@/lib/cart";

/** Empties the cart once an order is paid. */
export function ClearCart() {
  useEffect(() => {
    cartActions.clear();
    setPromoCode("");
  }, []);
  return null;
}
