"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, ShoppingBag } from "lucide-react";
import { cartActions, confirmAdded, useCartLines } from "@/lib/cart";
import type { Product } from "@/lib/products";
import { pricing } from "@/lib/promotions";
import { formatPrice } from "@/lib/store-config";
import { useSaleToday } from "./catalog-provider";

/** Small round "+" used on product cards. */
export function QuickAdd({ slug, name }: { slug: string; name: string }) {
  const inCart = useCartLines()[slug] ?? 0;
  return (
    <button
      type="button"
      onClick={() => {
        cartActions.add(slug);
        confirmAdded(`${name} added`);
      }}
      aria-label={`Add ${name} to cart`}
      className={`press flex h-10 items-center justify-center gap-1 rounded-full border border-wine/15 text-sm font-bold sm:h-11 ${ inCart ? "bg-berry px-3.5 text-white" : "w-10 bg-white text-wine hover:bg-sun sm:w-11" }`}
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

/**
 * Pack options as radio cards, then "Add to cart" (product page).
 * Each card shows its price, any sale saving and the cost per day before anything is picked.
 */
export function AddToCartPanel({ product, daysPerPack }: { product: Product; daysPerPack: number | null }) {
  const { slug, name } = product;
  const [qty, setQty] = useState(1);
  const inCart = useCartLines()[slug] ?? 0;
  const { regular, current, sale } = pricing(product, useSaleToday());
  const button = useRef<HTMLButtonElement>(null);
  const sticky = useScrolledPast(button);
  const add = () => {
    cartActions.add(slug, qty);
    confirmAdded(`${qty} × ${name} added`);
  };

  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2 font-display text-xs font-medium tracking-[0.12em] text-muted">CHOOSE YOUR PACK</legend>
        {packs.map((p) => {
          const on = qty === p.qty;
          const total = current !== null ? current * p.qty : null;
          const saving = sale && regular !== null && current !== null ? (regular - current) * p.qty : 0;
          const days = daysPerPack ? daysPerPack * p.qty : null;
          return (
            <label
              key={p.qty}
              className={`flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 transition-colors ${ on ? "border-berry bg-blush-soft" : "border-line bg-white hover:border-rose" }`}
            >
              <input type="radio" name="pack" value={p.qty} checked={on} onChange={() => setQty(p.qty)} className="peer sr-only" />
              <span
                aria-hidden
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border peer-focus-visible:ring-2 peer-focus-visible:ring-berry/40 ${on ? "border-berry" : "border-rose/60"}`}
              >
                {on && <span className="h-2.5 w-2.5 rounded-full bg-berry" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-display text-[13px] font-medium text-ink md:text-sm">
                  {p.label} <span className="font-normal text-muted">· {p.note}</span>
                </span>
                {(days || saving > 0) && (
                  <span className="text-[11px] text-muted md:text-xs">
                    {days && total !== null && `${days}-day supply · ${formatPrice(total / days)}/day`}
                    {days && saving > 0 && " · "}
                    {saving > 0 && <span className="font-medium text-danger">Save {formatPrice(saving)}</span>}
                  </span>
                )}
              </span>
              {total !== null && <span className="shrink-0 font-display text-sm font-semibold text-wine">{formatPrice(total)}</span>}
            </label>
          );
        })}
      </fieldset>
      <button
        ref={button}
        type="button"
        onClick={add}
        className="press mt-1 flex h-12 items-center justify-center gap-2 rounded-pill border border-wine/15 bg-berry font-display text-sm font-medium tracking-[0.1em] text-white hover:bg-berry-deep"
      >
        <ShoppingBag className="h-[18px] w-[18px]" aria-hidden />
        ADD TO CART
      </button>
      {inCart > 0 && <p className="text-center text-sm text-muted">{inCart} already in your cart</p>}

      {/* Phones: once the main button scrolls away, keep price and "Add" at the bottom of the screen. */}
      {sticky && (
        <div className="animate-pop-in fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift backdrop-blur md:hidden">
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-[13px] font-medium text-ink">{name}</span>
            <span className="text-xs text-muted">
              {packs.find((p) => p.qty === qty)?.label} · <b className="font-semibold text-wine">{formatPrice(current !== null ? current * qty : null)}</b>
            </span>
          </span>
          <button type="button" onClick={add} className="press flex h-11 shrink-0 items-center gap-2 rounded-pill bg-berry px-5 font-display text-sm font-medium tracking-[0.08em] text-white">
            <ShoppingBag className="h-4 w-4" aria-hidden />
            ADD TO CART
          </button>
        </div>
      )}
    </div>
  );
}

/** True once `ref` has scrolled up past the top of the screen. */
function useScrolledPast(ref: React.RefObject<HTMLElement | null>) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  // Lets the chat and cart bubbles move up out of the bar's way.
  useEffect(() => {
    const root = document.documentElement;
    if (past) root.dataset.stickyBuy = "";
    else delete root.dataset.stickyBuy;
    return () => {
      delete root.dataset.stickyBuy;
    };
  }, [past]);
  return past;
}
