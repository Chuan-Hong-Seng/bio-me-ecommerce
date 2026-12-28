"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Truck, Trash2, X } from "lucide-react";
import { cartActions, setPromoCode, showToast, usePromoCode } from "@/lib/cart";
import type { GoalInfo, Product } from "@/lib/products";
import { ProductRow } from "./product-row";
import { useCatalog } from "./catalog-provider";
import { useCartSummary } from "./cart-summary";
import { FreeDeliveryBar } from "./cart-drawer";
import { deliveryLine } from "@/lib/delivery-rules";
import { lookupPromoCode } from "@/app/cart/actions";
import { checkCode, codeValueLabel, parsePromo, todaySG } from "@/lib/promotions";
import { formatPrice, store } from "@/lib/store-config";

const minus = (n: number | null) => (n === null ? null : -n);

function EmptyCart({ products, goals, deliveryText }: { products: Product[]; goals: GoalInfo[]; deliveryText: string }) {
  const suggestions = products.filter((p) => p.inStock).slice(0, 6);
  const promo = parsePromo(usePromoCode());

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {promo && (
        <section className="flex items-stretch overflow-hidden rounded-[24px] border border-berry/15 bg-white shadow-card">
          <div className="flex shrink-0 flex-col items-center justify-center gap-0.5 bg-berry px-5 py-4 text-white sm:px-7">
            <span className="font-serif text-2xl leading-none font-medium tracking-tight sm:text-[28px]">{promo.type === "percent" ? `${promo.value}%` : `S$${promo.value}`}</span>
            <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-white/75">off</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-3 border-l-2 border-dashed border-berry/20 px-4 py-3.5 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold tracking-[0.18em] uppercase text-muted">Your code is saved</p>
              <p className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-dashed border-berry/40 bg-blush-soft px-2 py-0.5 font-mono text-[13px] font-semibold tracking-[0.08em] text-berry-deep">{promo.code}</span>
                <span className="text-sm text-ink-soft">{promo.description}</span>
              </p>
              <p className="mt-1 text-xs text-muted">Add products and it comes off at checkout.</p>
            </div>
            <button
              type="button"
              onClick={() => setPromoCode("")}
              aria-label={`Remove code ${promo.code}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-blush hover:text-wine"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </section>
      )}
      <section className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 shadow-card sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush text-berry">
          <ShoppingBag className="size-5" strokeWidth={1.7} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-medium tracking-tight text-ink md:text-[22px]">Your cart is empty</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">Add a favourite below, or shop by goal.</p>
          {goals.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {goals.map((g) => (
                <li key={g.id}>
                  <Link
                    href={`/shop/${g.id}`}
                    className="press inline-flex h-8 items-center rounded-pill border border-line bg-paper px-3 text-[12px] font-medium text-ink-soft hover:border-berry hover:text-berry"
                  >
                    {g.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 flex items-center gap-2 text-xs text-muted">
            <Truck className="size-3.5 shrink-0 text-berry" aria-hidden />
            {deliveryText}
          </p>
        </div>
        <Link href="/shop" className="press inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-pill bg-berry px-5 text-sm font-semibold text-white hover:bg-berry-deep sm:self-center">
          Shop the collection <ArrowRight className="size-4 shrink-0" aria-hidden />
        </Link>
      </section>

      {suggestions.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-serif text-[22px] font-medium tracking-tight text-ink md:text-[28px]">You might like</h2>
              <p className="text-sm text-muted">Swipe to see more, then tap + to add.</p>
            </div>
            <Link href="/shop" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline decoration-line decoration-2 underline-offset-[6px] hover:text-berry hover:decoration-berry">
              Shop all <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ProductRow products={suggestions} />
        </section>
      )}
    </div>
  );
}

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
      <span className="flex min-w-0 gap-2">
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
          className="h-11 w-0 min-w-0 flex-1 rounded-xl border border-line px-3 font-display tracking-[0.04em] outline-none placeholder:font-sans placeholder:tracking-normal focus:border-berry aria-[invalid=true]:border-danger"
        />
        <button
          type="submit"
          disabled={checking}
          className="press h-11 shrink-0 rounded-xl border border-wine/15 bg-sun px-4 font-display text-sm font-medium tracking-[0.06em] text-wine disabled:opacity-60"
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
  const { products, goals } = useCatalog();
  const { overseas, rows, count, regularTotal, subtotal, saleSavings, hasSale, code, codeDiscount, deliveryFee, total, toFreeDelivery, delivery } = useCartSummary();

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-[1200px] flex-col gap-5 px-4 pb-16 pt-6 sm:px-6 md:gap-6 md:pb-24 md:pt-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-medium tracking-tight text-ink md:text-[44px]">Your cart</h1>
        {count > 0 && (
          <span className="rounded-pill bg-blush px-3 py-1 text-sm font-medium text-berry">{count} {count === 1 ? "item" : "items"}</span>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyCart products={products} goals={goals} deliveryText={deliveryLine(delivery, formatPrice)} />
      ) : (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <ul className="flex min-w-0 flex-col gap-3">
            {rows.map(({ product: p, qty, regular, current, sale }) => (
              <li key={p.slug} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 rounded-[24px] border border-line bg-white p-3 shadow-card sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-4 sm:p-4">
                <Link href={`/products/${p.slug}`} className="relative size-18 shrink-0 sm:size-24 overflow-hidden rounded-2xl bg-blush">
                  <Image src={p.images.card} alt={p.name} fill sizes="(min-width: 640px) 96px, 72px" className="object-cover" />
                  {sale && (
                    <span className="absolute left-1.5 top-1.5 rounded-md border border-wine/15 bg-sun px-1.5 font-display text-[10px] font-medium text-wine">
                      -{sale.percentOff}%
                    </span>
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link href={`/products/${p.slug}`} className="font-display text-base font-semibold leading-snug sm:text-lg text-ink hover:text-berry">
                    {p.name}
                  </Link>
                  <span className="text-sm text-muted">
                    {p.size} · {p.flavour}
                  </span>
                  {sale && <span className="text-xs font-bold text-danger">{(sale.label ?? "Sale")} · {sale.percentOff}% off</span>}
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                    <span className="flex h-11 items-center rounded-pill border border-line bg-paper px-1">
                      <button
                        type="button"
                        onClick={() => cartActions.set(p.slug, qty - 1)}
                        aria-label={`Decrease ${p.name}`}
                        className="flex h-10 w-8 items-center justify-center rounded-full text-wine hover:bg-blush"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">{qty}</span>
                      <button
                        type="button"
                        onClick={() => cartActions.set(p.slug, qty + 1)}
                        aria-label={`Increase ${p.name}`}
                        className="flex h-10 w-8 items-center justify-center rounded-full text-wine hover:bg-blush"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </span>
                    <button type="button" onClick={() => cartActions.remove(p.slug)} className="inline-flex min-h-11 items-center gap-1 text-xs text-muted hover:text-danger hover:underline">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Remove
                    </button>
                  </div>
                </div>
                <span className="col-start-2 flex flex-wrap items-baseline gap-x-2 border-t border-line-soft pt-2 sm:col-start-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0 sm:text-right">
                  <b className="text-sm font-semibold">{formatPrice(current === null ? null : current * qty)}</b>
                  {sale && regular !== null && <s className="text-xs text-faint">{formatPrice(regular * qty)}</s>}
                </span>
              </li>
            ))}
          </ul>

          <aside className="flex w-full min-w-0 max-w-full flex-col gap-4 overflow-x-clip rounded-[28px] border border-line bg-white p-5 shadow-card lg:sticky lg:top-32">
            <h2 className="font-display text-xl font-medium text-ink">Order summary</h2>
            <FreeDeliveryBar toGo={toFreeDelivery} freeOver={delivery.freeOver} free={deliveryFee === 0 && delivery.fee > 0} />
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
                <dt>Delivery{overseas && " in Singapore"}</dt>
                <dd className={deliveryFee === 0 ? "font-semibold text-success" : undefined}>{deliveryFee === null ? "Calculated at checkout" : deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}</dd>
              </div>
            </dl>
            {overseas && <p className="-mt-2 text-xs text-muted">Delivering overseas? You&apos;ll see the fee for your country at checkout.</p>}
            <span className="h-0.5 bg-line-soft" />
            <p className="flex items-baseline justify-between rounded-2xl bg-blush px-4 py-3">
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
            <p className="break-words text-xs leading-relaxed text-muted">We accept {store.paymentMethods.join(", ").toLowerCase()}.</p>
          </aside>
        </div>
      )}
    </main>
  );
}
