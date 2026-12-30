"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowRight, Check, Minus, Plus, Truck, X } from "lucide-react";
import { cartActions, cartDrawer, useCartDrawer, useCartLines } from "@/lib/cart";
import { pricing } from "@/lib/promotions";
import { formatPrice } from "@/lib/store-config";
import { useCatalog } from "./catalog-provider";
import { useCartSummary } from "./cart-summary";

/** "Add S$12.00 more for free delivery" with a progress bar; nothing when free delivery is off. */
export function FreeDeliveryBar({ toGo, freeOver, free }: { toGo: number | null; freeOver: number | null; free: boolean }) {
  if (freeOver === null || (toGo === null && !free)) return null;
  const pct = toGo === null ? 100 : Math.max(4, Math.min(100, ((freeOver - toGo) / freeOver) * 100));
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-tint-sky px-3.5 py-3">
      <p className="flex items-center gap-2 text-[13px] text-ink">
        <Truck className="size-4 shrink-0 text-berry" aria-hidden />
        {toGo === null ? (
          <span className="font-semibold">You&apos;ve unlocked free delivery</span>
        ) : (
          <span>
            Add <b className="font-semibold">{formatPrice(toGo)}</b> more for free delivery
          </span>
        )}
      </p>
      <span className="h-1.5 overflow-hidden rounded-pill bg-white" role="progressbar" aria-label="Progress to free delivery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <span className="block h-full rounded-pill bg-berry transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

/** Up to three in-stock products not in the cart, other goals first. */
function useCrossSell() {
  const lines = useCartLines();
  const { products, getProduct } = useCatalog();
  const goals = new Set(Object.keys(lines).map((s) => getProduct(s)?.goal));
  const candidates = products.filter((p) => p.inStock && p.price !== null && !lines[p.slug]);
  return [...candidates.filter((p) => !goals.has(p.goal)), ...candidates.filter((p) => goals.has(p.goal))].slice(0, 3);
}

/** Pages with their own cart summary don't need the drawer. */
const noDrawer = (path: string) => path === "/cart" || path.startsWith("/checkout") || path.startsWith("/admin");

export function CartDrawer() {
  const pathname = usePathname();
  // Moving to another page (link or browser back) closes the drawer.
  useEffect(() => cartDrawer.close(), [pathname]);
  return noDrawer(pathname) ? null : <Drawer />;
}

function Drawer() {
  const { open, note } = useCartDrawer();
  const ref = useRef<HTMLDialogElement>(null);
  const { overseas, rows, count, subtotal, deliveryFee, total, toFreeDelivery, delivery } = useCartSummary();
  const { today } = useCatalog();
  const crossSell = useCrossSell();

  useEffect(() => cartDrawer.mount(), []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label="Your cart"
      onClose={() => cartDrawer.close()}
      // A click on the dimmed backdrop lands on the dialog itself.
      onClick={(e) => e.target === e.currentTarget && cartDrawer.close()}
      className="m-0 ml-auto h-dvh max-h-none w-[min(420px,100vw)] max-w-none bg-paper p-0 text-ink shadow-lift backdrop:bg-wine-deep/45 open:animate-drawer-in"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="flex-1 font-serif text-2xl font-medium tracking-tight">
            Your cart <span className="font-sans text-base font-normal text-muted">({count})</span>
          </h2>
          <button type="button" onClick={() => cartDrawer.close()} aria-label="Close cart" className="flex size-10 items-center justify-center rounded-full border border-line bg-white text-wine hover:border-wine">
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          {note && (
            <p role="status" className="flex items-center gap-2 rounded-xl bg-success-soft px-3 py-2 text-[13px] font-medium text-success">
              <Check className="size-4 shrink-0" strokeWidth={2.6} aria-hidden />
              {note}
            </p>
          )}

          <FreeDeliveryBar toGo={toFreeDelivery} freeOver={delivery.freeOver} free={deliveryFee === 0 && delivery.fee > 0} />

          {rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Your cart is empty.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {rows.map(({ product: p, qty, current, regular, sale }) => (
                <li key={p.slug} className="flex gap-3 rounded-2xl border border-line bg-white p-2.5">
                  <Link href={`/products/${p.slug}`} onClick={() => cartDrawer.close()} className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-blush">
                    <Image src={p.images.card} alt={p.name} fill sizes="64px" className="object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex items-start justify-between gap-2">
                      <Link href={`/products/${p.slug}`} onClick={() => cartDrawer.close()} className="font-display text-sm font-semibold leading-snug hover:text-berry">
                        {p.name}
                      </Link>
                      <span className="flex shrink-0 flex-col items-end text-sm">
                        <b className="font-semibold">{formatPrice(current === null ? null : current * qty)}</b>
                        {sale && regular !== null && <s className="text-[11px] text-faint">{formatPrice(regular * qty)}</s>}
                      </span>
                    </span>
                    <span className="flex h-9 w-fit items-center rounded-pill border border-line bg-paper px-0.5">
                      <button type="button" onClick={() => cartActions.set(p.slug, qty - 1)} aria-label={`Decrease ${p.name}`} className="flex size-8 items-center justify-center rounded-full text-wine hover:bg-blush">
                        <Minus className="size-3.5" aria-hidden />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
                      <button type="button" onClick={() => cartActions.set(p.slug, qty + 1)} aria-label={`Increase ${p.name}`} className="flex size-8 items-center justify-center rounded-full text-wine hover:bg-blush">
                        <Plus className="size-3.5" aria-hidden />
                      </button>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {crossSell.length > 0 && (
            <section className="flex flex-col gap-2.5 pt-1">
              <h3 className="font-display text-xs font-semibold tracking-[0.12em] text-muted">COMPLETE YOUR ROUTINE</h3>
              <ul className="flex flex-col gap-2">
                {crossSell.map((p) => (
                  <li key={p.slug} className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-2.5">
                    <Link href={`/products/${p.slug}`} onClick={() => cartDrawer.close()} className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-blush">
                      <Image src={p.images.card} alt={p.name} fill sizes="48px" className="object-cover" />
                    </Link>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <Link href={`/products/${p.slug}`} onClick={() => cartDrawer.close()} className="truncate text-[13px] font-medium hover:text-berry">
                        {p.name}
                      </Link>
                      <span className="text-xs text-muted">{formatPrice(pricing(p, today).current)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => cartActions.add(p.slug)}
                      aria-label={`Add ${p.name} to cart`}
                      className="press flex h-9 shrink-0 items-center gap-1 rounded-pill border border-wine/15 bg-sun px-3 text-xs font-semibold text-wine"
                    >
                      <Plus className="size-3.5" strokeWidth={2.6} aria-hidden /> Add
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {rows.length > 0 && (
          <footer className="flex flex-col gap-3 border-t border-line bg-white px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <dl className="flex flex-col gap-1.5 text-sm text-ink-soft">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Delivery{overseas && " in Singapore"}</dt>
                <dd className={deliveryFee === 0 ? "font-semibold text-success" : undefined}>{deliveryFee === null ? "Calculated at checkout" : deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-base font-semibold text-ink">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>
            {overseas && <p className="-mt-1.5 text-xs text-muted">Overseas delivery is calculated from parcel weight at checkout.</p>}
            {total !== null && (
              <Link href="/checkout" onClick={() => cartDrawer.close()} className="press inline-flex h-12 items-center justify-center gap-2 rounded-pill bg-berry font-semibold text-white hover:bg-berry-deep">
                Checkout <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
            <Link href="/cart" onClick={() => cartDrawer.close()} className="text-center text-sm font-medium text-ink underline decoration-line decoration-2 underline-offset-4 hover:text-berry">
              View cart{total !== null && " and promo codes"}
            </Link>
          </footer>
        )}
      </div>
    </dialog>
  );
}
