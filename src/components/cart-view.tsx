"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { cartActions, setPromoCode, showToast, useCartLines, usePromoCode } from "@/lib/cart";
import type { Product } from "@/lib/products";
import { useCatalog } from "./catalog-provider";
import { lookupPromoCode } from "@/app/cart/actions";
import { checkCode, codeValueLabel, parsePromo, pricing, todaySG } from "@/lib/promotions";
import { deliveryFeeFor, formatPrice, store } from "@/lib/store-config";

const minus = (n: number | null) => (n === null ? null : -n);

function PromoBox({ subtotal }: { subtotal: number | null }) {
  const promo = parsePromo(usePromoCode());
  const applied = promo?.code;
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [checking, startChecking] = useTransition();

  // Re-check the applied code as the cart changes (e.g. falls below the minimum spend).
  const check = promo ? checkCode(promo, subtotal, todaySG()) : null;

  if (applied && check) {
    return (
      <div className={`flex flex-col gap-1.5 rounded-2xl border p-3 ${check.ok ? "border-success/30 bg-success-soft" : "border-danger/30 bg-danger-soft"}`}>
        <span className="flex items-center gap-2">
          <Tag className={`h-4 w-4 ${check.ok ? "text-success" : "text-danger"}`} aria-hidden />
          <b className="font-display tracking-[0.04em] text-ink">{applied}</b>
          {check.ok && <span className="text-sm text-success">{codeValueLabel(check.promo)}</span>}
          <button
            type="button"
            onClick={() => setPromoCode("")}
            aria-label={`Remove code ${applied}`}
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-white hover:text-wine"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </span>
        <span role="status" className={`text-xs ${check.ok ? "text-ink-soft" : "text-danger"}`}>
          {check.ok ? check.promo.description : check.error}
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startChecking(async () => {
          const found = await lookupPromoCode(input);
          const r = found.ok ? checkCode(found.promo, subtotal, todaySG()) : found;
          if (!r.ok) {
            setError(r.error);
            return;
          }
          setPromoCode(JSON.stringify(r.promo));
          setInput("");
          setError("");
          showToast(`${r.promo.code} applied · ${codeValueLabel(r.promo)}`);
        });
      }}
      className="flex flex-col gap-2"
    >
      <label htmlFor="promo" className="font-display text-sm font-bold text-ink">
        Have a promo code?
      </label>
      <span className="flex gap-2">
        <input
          id="promo"
          value={input}
          onChange={(e) => {
            setInput(e.target.value.toUpperCase());
            setError("");
          }}
          placeholder="Enter code"
          autoComplete="off"
          aria-invalid={!!error}
          aria-describedby={error ? "promo-error" : undefined}
          className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 font-display tracking-[0.04em] outline-none placeholder:font-sans placeholder:tracking-normal focus:border-berry aria-[invalid=true]:border-danger"
        />
        <button
          type="submit"
          disabled={checking}
          className="press h-11 rounded-xl border border-wine/15 bg-sun px-4 font-display text-sm font-medium tracking-[0.06em] text-wine disabled:opacity-60"
        >
          {checking ? "CHECKING…" : "APPLY"}
        </button>
      </span>
      {error && (
        <span id="promo-error" role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </form>
  );
}

export function CartView() {
  const lines = useCartLines();
  const { getProduct } = useCatalog();
  const appliedPromo = parsePromo(usePromoCode());
  const rows = Object.entries(lines)
    .map(([slug, qty]) => ({ product: getProduct(slug), qty }))
    .filter((r): r is { product: Product; qty: number } => !!r.product)
    .map((r) => ({ ...r, ...pricing(r.product) }));

  const count = rows.reduce((a, r) => a + r.qty, 0);
  const priced = rows.every((r) => r.regular !== null);
  const regularTotal = priced ? rows.reduce((a, r) => a + (r.regular ?? 0) * r.qty, 0) : null;
  const subtotal = priced ? rows.reduce((a, r) => a + (r.current ?? 0) * r.qty, 0) : null;
  const saleSavings = regularTotal !== null && subtotal !== null ? regularTotal - subtotal : null;
  const hasSale = rows.some((r) => r.onSale);

  const code = appliedPromo ? checkCode(appliedPromo, subtotal, todaySG()) : null;
  const codeDiscount = code?.ok ? code.discount : null;
  const total = subtotal === null ? null : Math.max(0, subtotal - (codeDiscount ?? 0)) + deliveryFeeFor(subtotal - (codeDiscount ?? 0));

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-4 pb-16 pt-6 sm:px-6 md:gap-6 md:pb-24 md:pt-12">
      <h1 className="font-serif text-[28px] font-medium tracking-[-0.01em] text-ink md:text-[44px]">
        Your cart {count > 0 && <span className="font-sans text-lg font-normal normal-case tracking-normal text-muted">({count} {count === 1 ? "item" : "items"})</span>}
      </h1>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[28px] border border-line bg-white px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-berry">
            <ShoppingBag className="h-7 w-7" strokeWidth={1.8} aria-hidden />
          </span>
          <h2 className="font-serif text-2xl font-medium text-wine">Your cart is empty</h2>
          <p className="max-w-[360px] text-muted">Find the right support for your hair, skin, sleep, immunity or digestion.</p>
          <Link href="/shop" className="press mt-2 inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-6 font-semibold text-white hover:bg-berry-deep">
            Shop the collection <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
          <ul className="flex flex-col divide-y divide-line-soft rounded-[28px] border border-line bg-white">
            {rows.map(({ product: p, qty, regular, current, sale }) => (
              <li key={p.slug} className="flex gap-4 p-4">
                <Link href={`/products/${p.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-blush">
                  <Image src={p.images.card} alt="" fill sizes="96px" className="object-cover" />
                  {sale && (
                    <span className="absolute left-1.5 top-1.5 rounded-md border border-wine/15 bg-sun px-1.5 font-display text-[10px] font-medium text-wine">
                      -{sale.percentOff}%
                    </span>
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link href={`/products/${p.slug}`} className="font-display text-lg font-bold leading-snug text-ink hover:text-berry">
                    {p.name}
                  </Link>
                  <span className="text-sm text-muted">
                    {p.size} · {p.flavour}
                  </span>
                  {sale && <span className="text-xs font-bold text-danger">{(sale.label ?? "Sale")} · {sale.percentOff}% off</span>}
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
                <span className="flex shrink-0 flex-col items-end text-right">
                  <b className="text-sm font-semibold">{formatPrice(current === null ? null : current * qty)}</b>
                  {sale && regular !== null && <s className="text-xs text-faint">{formatPrice(regular * qty)}</s>}
                </span>
              </li>
            ))}
          </ul>

          <aside className="flex flex-col gap-4 rounded-[28px] border border-line bg-white p-5 lg:sticky lg:top-32">
            <h2 className="font-display text-xl font-medium text-ink">Order summary</h2>
            <PromoBox subtotal={subtotal} />
            <span className="h-0.5 bg-line-soft" />
            <dl className="flex flex-col gap-2.5 text-sm text-ink-soft">
              {hasSale && (
                <div className="flex justify-between">
                  <dt>Regular price</dt>
                  <dd>{formatPrice(regularTotal)}</dd>
                </div>
              )}
              {hasSale && (
                <div className="flex justify-between font-semibold text-danger">
                  <dt>Sale savings</dt>
                  <dd>{saleSavings === null ? "Applied" : formatPrice(minus(saleSavings))}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              {code?.ok && (
                <div className="flex justify-between font-semibold text-success">
                  <dt>Promo {code.promo.code}</dt>
                  <dd>{codeDiscount === null ? codeValueLabel(code.promo) : formatPrice(minus(codeDiscount))}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>{subtotal === null ? "Calculated at checkout" : deliveryFeeFor(subtotal - (codeDiscount ?? 0)) === 0 ? "Free" : formatPrice(deliveryFeeFor(subtotal - (codeDiscount ?? 0)))}</dd>
              </div>
            </dl>
            <span className="h-0.5 bg-line-soft" />
            <p className="flex items-baseline justify-between">
              <b className="font-display text-lg">Total</b>
              <b className="font-serif text-2xl font-medium">{formatPrice(total)}</b>
            </p>
            {saleSavings !== null && saleSavings + (codeDiscount ?? 0) > 0 && (
              <p className="rounded-xl bg-success-soft px-3 py-2 text-center text-sm font-semibold text-success">
                You save {formatPrice(saleSavings + (codeDiscount ?? 0))} on this order
              </p>
            )}
            {total === null ? (
              <button type="button" disabled className="h-[52px] cursor-not-allowed rounded-pill bg-faint font-semibold text-white">
                Prices coming soon
              </button>
            ) : (
              <Link href="/checkout" className="press inline-flex h-[52px] items-center justify-center gap-2 rounded-pill bg-berry font-semibold text-white hover:bg-berry-deep">
                Checkout <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}
            <p className="text-xs leading-relaxed text-muted">We accept {store.paymentMethods.join(", ").toLowerCase()}.</p>
          </aside>
        </div>
      )}
    </main>
  );
}
