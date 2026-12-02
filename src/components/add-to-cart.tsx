"use client";

import { useState } from "react";
import { Plus, ShoppingBag } from "lucide-react";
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
      className={`press flex h-10 items-center justify-center gap-1 rounded-full border-2 border-wine text-sm font-bold sm:h-11 ${
        inCart ? "bg-berry px-3.5 text-white" : "w-10 bg-white text-wine hover:bg-sun sm:w-11"
      }`}
    >
      <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} aria-hidden />
      {inCart > 0 && <span>{inCart}</span>}
    </button>
  );
}

const packs = [
  { qty: 1, label: "Buy 1", note: "Try it" },
  { qty: 2, label: "Buy 2", note: "Stock up" },
  { qty: 3, label: "Buy 3", note: "Share with family" },
];

/** Pack options as radio cards, then "Add to cart" (product page). */
export function AddToCartPanel({ slug, name }: { slug: string; name: string }) {
  const [qty, setQty] = useState(1);
  const inCart = useCartLines()[slug] ?? 0;

  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2 font-display text-sm font-extrabold tracking-[0.1em] text-berry">CHOOSE YOUR PACK:</legend>
        {packs.map((p) => {
          const on = qty === p.qty;
          return (
            <label
              key={p.qty}
              className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 px-4 py-4 transition-colors md:px-5 ${
                on ? "border-berry bg-blush-soft" : "border-line bg-white hover:border-rose"
              }`}
            >
              <input type="radio" name="pack" value={p.qty} checked={on} onChange={() => setQty(p.qty)} className="peer sr-only" />
              <span
                aria-hidden
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-berry/40 ${on ? "border-berry" : "border-rose/60"}`}
              >
                {on && <span className="h-3 w-3 rounded-full bg-berry" />}
              </span>
              <span className="flex-1 font-display text-[15px] font-extrabold tracking-[0.03em] text-ink md:text-base">
                ({p.label.toUpperCase()}) {name.toUpperCase()}
              </span>
              <span className="hidden text-xs font-semibold text-muted sm:block">{p.note}</span>
            </label>
          );
        })}
      </fieldset>
      <button
        type="button"
        onClick={() => {
          cartActions.add(slug, qty);
          showToast(`${qty} × ${name} added`, "/cart");
        }}
        className="press mt-1 flex h-14 items-center justify-center gap-2.5 rounded-pill border-2 border-wine bg-berry font-display text-base font-extrabold tracking-[0.08em] text-white shadow-[4px_4px_0_var(--color-wine)] hover:bg-berry-deep"
      >
        <ShoppingBag className="h-5 w-5" aria-hidden />
        ADD TO CART
      </button>
      {inCart > 0 && <p className="text-center text-sm text-muted">{inCart} already in your cart</p>}
    </div>
  );
}
