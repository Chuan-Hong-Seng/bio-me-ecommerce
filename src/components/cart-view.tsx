"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { cartActions, useCartLines } from "@/lib/cart";
import { getProduct } from "@/lib/products";
import { formatPrice, store } from "@/lib/store-config";

export function CartView() {
  const lines = useCartLines();
  const rows = Object.entries(lines)
    .map(([slug, qty]) => ({ product: getProduct(slug), qty }))
    .filter((r): r is { product: NonNullable<ReturnType<typeof getProduct>>; qty: number } => !!r.product);

  const count = rows.reduce((a, r) => a + r.qty, 0);
  const priced = rows.every((r) => r.product.price !== null);
  const total = priced ? rows.reduce((a, r) => a + (r.product.price ?? 0) * r.qty, 0) : null;

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 pb-20 pt-8 sm:px-6 md:pt-12">
      <h1 className="font-display text-[34px] font-black uppercase tracking-[-0.03em] text-ink md:text-[56px]">
        Your cart {count > 0 && <span className="font-sans text-lg font-normal text-muted">({count} {count === 1 ? "item" : "items"})</span>}
      </h1>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-card border border-line bg-white px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-berry">
            <ShoppingBag className="h-7 w-7" strokeWidth={1.8} aria-hidden />
          </span>
          <h2 className="font-display text-2xl font-bold text-wine">Your cart is empty</h2>
          <p className="max-w-[360px] text-muted">Find the right support for your hair, skin, sleep, immunity or digestion.</p>
          <Link href="/shop" className="press mt-2 inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-6 font-semibold text-white hover:bg-berry-deep">
            Shop the collection <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <ul className="flex flex-col divide-y divide-line-soft rounded-card border border-line bg-white">
            {rows.map(({ product: p, qty }) => (
              <li key={p.slug} className="flex gap-4 p-4">
                <Link href={`/products/${p.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-blush">
                  <Image src={p.images.card} alt="" fill sizes="96px" className="object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link href={`/products/${p.slug}`} className="font-display text-lg font-semibold leading-snug text-wine hover:text-berry">
                    {p.name}
                  </Link>
                  <span className="text-sm text-muted">
                    {p.size} · {p.flavour}
                  </span>
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                    <span className="flex h-10 items-center rounded-pill border border-line px-1">
                      <button
                        type="button"
                        onClick={() => cartActions.set(p.slug, qty - 1)}
                        aria-label={`Decrease ${p.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-wine hover:bg-blush"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => cartActions.set(p.slug, qty + 1)}
                        aria-label={`Increase ${p.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-wine hover:bg-blush"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </span>
                    <button type="button" onClick={() => cartActions.remove(p.slug)} className="inline-flex items-center gap-1 text-sm text-danger hover:underline">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Remove
                    </button>
                  </div>
                </div>
                <span className="shrink-0 text-right text-sm font-semibold">{formatPrice(p.price === null ? null : p.price * qty)}</span>
              </li>
            ))}
          </ul>

          <aside className="flex flex-col gap-4 rounded-card border border-line bg-white p-5 lg:sticky lg:top-32">
            <h2 className="font-display text-xl font-bold text-wine">Order summary</h2>
            <p className="flex justify-between text-sm text-ink-soft">
              Subtotal<span>{formatPrice(total)}</span>
            </p>
            <p className="flex justify-between text-sm text-ink-soft">
              Delivery<span>Calculated at checkout</span>
            </p>
            <span className="h-px bg-line-soft" />
            <p className="flex items-baseline justify-between">
              <b>Total</b>
              <b className="text-xl">{formatPrice(total)}</b>
            </p>
            <button type="button" disabled className="h-[52px] cursor-not-allowed rounded-pill bg-faint font-semibold text-white">
              Checkout opens soon
            </button>
            <p className="text-xs leading-relaxed text-muted">We accept {store.paymentMethods.join(", ").toLowerCase()}.</p>
          </aside>
        </div>
      )}
    </main>
  );
}
