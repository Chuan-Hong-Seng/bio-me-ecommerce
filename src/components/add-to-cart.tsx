"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { cartActions, showToast, useCartLines } from "@/lib/cart";

/** Small round "+" used on product cards. */
export function QuickAdd({ slug, name }: { slug: string; name: string }) {
  const inCart = useCartLines()[slug] ?? 0;
  return (
    <button
      type="button"
      onClick={() => {
        cartActions.add(slug);
        showToast(`${name} added`, "/cart");
      }}
      aria-label={`Add ${name} to cart`}
      className={`press flex h-11 items-center justify-center gap-1.5 rounded-full text-sm font-semibold shadow-card ${
        inCart ? "bg-berry px-4 text-white" : "w-11 bg-white text-berry hover:bg-blush"
      }`}
    >
      <Plus className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden />
      {inCart > 0 && <span>{inCart}</span>}
    </button>
  );
}

/** Quantity picker plus "Add to cart" on the product page. */
export function AddToCartPanel({ slug, name }: { slug: string; name: string }) {
  const [qty, setQty] = useState(1);
  const inCart = useCartLines()[slug] ?? 0;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex gap-3">
        <span className="flex h-[52px] items-center rounded-pill border border-line bg-white px-1.5">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="press flex h-10 w-10 items-center justify-center rounded-full text-wine hover:bg-blush"
          >
            <Minus className="h-4 w-4" aria-hidden />
          </button>
          <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(20, q + 1))}
            aria-label="Increase quantity"
            className="press flex h-10 w-10 items-center justify-center rounded-full text-wine hover:bg-blush"
          >
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </span>
        <button
          type="button"
          onClick={() => {
            cartActions.add(slug, qty);
            showToast(`${qty} × ${name} added`, "/cart");
            setQty(1);
          }}
          className="press flex h-[52px] flex-1 items-center justify-center gap-2 rounded-pill bg-berry font-semibold text-white shadow-[0_10px_24px_rgba(163,33,74,0.28)] hover:bg-berry-deep"
        >
          <ShoppingBag className="h-[18px] w-[18px]" aria-hidden />
          Add to cart
        </button>
      </div>
      {inCart > 0 && <p className="text-sm text-muted">{inCart} already in your cart</p>}
    </div>
  );
}
