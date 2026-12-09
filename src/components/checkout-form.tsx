"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { startCheckout, type CheckoutState } from "@/app/checkout/actions";
import { useCartLines, usePromoCode } from "@/lib/cart";
import { checkCode, parsePromo, pricing, todaySG } from "@/lib/promotions";
import { deliveryFeeFor, formatPrice, store } from "@/lib/store-config";
import { useCatalog } from "./catalog-provider";

type Defaults = { name: string; phone: string; address: string; postalCode: string };

const field =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-ink/50 focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-ink)_6%,transparent)]";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-display text-sm font-bold text-ink">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function CheckoutForm({ defaults, cancelled }: { defaults: Defaults; cancelled?: string }) {
  const lines = useCartLines();
  const promoRaw = usePromoCode();
  const { getProduct } = useCatalog();
  const [state, action, pending] = useActionState<CheckoutState, FormData>(async (prev, data) => {
    const result = await startCheckout(prev, data);
    // Hand off to Stripe; the cart is cleared on the success page.
    if (result.url) window.location.assign(result.url);
    return result;
  }, {});

  const rows = Object.entries(lines)
    .map(([slug, qty]) => ({ product: getProduct(slug), qty }))
    .filter((r) => !!r.product)
    .map((r) => ({ ...r, product: r.product!, ...pricing(r.product!) }));
  const priced = rows.length > 0 && rows.every((r) => r.current !== null);
  const subtotal = priced ? rows.reduce((t, r) => t + (r.current ?? 0) * r.qty, 0) : null;
  const promo = parsePromo(promoRaw);
  const code = promo ? checkCode(promo, subtotal, todaySG()) : null;
  const discount = code?.ok ? (code.discount ?? 0) : 0;
  const delivery = subtotal === null ? null : deliveryFeeFor(subtotal - discount);
  const total = subtotal === null || delivery === null ? null : subtotal - discount + delivery;

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[28px] border border-line bg-white px-6 py-16 text-center">
        <h2 className="font-serif text-2xl font-medium text-wine">Your cart is empty</h2>
        <Link href="/shop" className="press mt-2 inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-6 font-semibold text-white hover:bg-berry-deep">
          Shop the collection
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
      <input type="hidden" name="cart" value={JSON.stringify(lines)} />
      <input type="hidden" name="promo" value={code?.ok ? code.promo.code : ""} />

      <section className="flex flex-col gap-5 rounded-[28px] border border-line bg-white p-5 md:p-7">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-medium text-ink">Delivery details</h2>
          <p className="text-sm text-muted">We deliver across Singapore. Free delivery from S${store.freeDeliveryFrom}.</p>
        </div>
        {cancelled && (
          <p role="status" className="rounded-xl bg-sun/40 px-4 py-3 text-sm text-ink">
            Payment for order {cancelled} wasn&apos;t completed. Your cart is still here, so you can try again.
          </p>
        )}
        <Field label="Full name">
          <input name="name" required autoComplete="name" defaultValue={defaults.name} className={field} />
        </Field>
        <Field label="Phone" hint="The courier calls this number if they can't find you.">
          <input name="phone" required type="tel" autoComplete="tel" inputMode="tel" placeholder="+65 9123 4567" defaultValue={defaults.phone} className={field} />
        </Field>
        <Field label="Address">
          <input name="address" required autoComplete="street-address" placeholder="Blk 123 Tampines St 11, #05-67" defaultValue={defaults.address} className={field} />
        </Field>
        <Field label="Postal code">
          <input name="postalCode" required inputMode="numeric" autoComplete="postal-code" pattern="\d{6}" maxLength={6} placeholder="521123" defaultValue={defaults.postalCode} className={`${field} max-w-[200px]`} />
        </Field>
        <label className="flex items-center gap-2.5 text-sm text-ink-soft">
          <input type="checkbox" name="save" defaultChecked className="h-4 w-4 accent-[var(--color-berry)]" />
          Save these details for next time
        </label>
        <Link href="/cart" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to cart
        </Link>
      </section>

      <aside className="flex flex-col gap-4 rounded-[28px] border border-line bg-white p-5 lg:sticky lg:top-32">
        <h2 className="font-display text-xl font-medium text-ink">Your order</h2>
        <ul className="flex flex-col gap-3">
          {rows.map(({ product: p, qty, current }) => (
            <li key={p.slug} className="flex items-center gap-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-blush">
                <Image src={p.images.card} alt="" fill sizes="56px" className="object-cover" />
                <span className="absolute -top-0 -right-0 flex h-5 min-w-5 items-center justify-center rounded-bl-lg bg-ink px-1 text-[11px] font-semibold text-white">{qty}</span>
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{p.name}</span>
              <span className="text-sm font-semibold tabular-nums">{formatPrice(current === null ? null : current * qty)}</span>
            </li>
          ))}
        </ul>
        <span className="h-0.5 bg-line-soft" />
        <dl className="flex flex-col gap-2.5 text-sm text-ink-soft">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
          </div>
          {code?.ok && (
            <div className="flex justify-between text-success">
              <dt>Promo {code.promo.code}</dt>
              <dd className="tabular-nums">−{formatPrice(discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd className="tabular-nums">{delivery === null ? "—" : delivery === 0 ? "Free" : formatPrice(delivery)}</dd>
          </div>
        </dl>
        <span className="h-0.5 bg-line-soft" />
        <p className="flex items-baseline justify-between">
          <b className="font-display text-lg">Total</b>
          <b className="font-serif text-2xl font-medium">{formatPrice(total)}</b>
        </p>
        {state.error && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending || !priced || !!state.url}
          className="press inline-flex h-[52px] items-center justify-center gap-2 rounded-pill bg-berry font-semibold text-white transition-colors hover:bg-berry-deep disabled:cursor-not-allowed disabled:bg-faint"
        >
          <Lock className="h-4 w-4" aria-hidden />
          {!priced ? "Prices coming soon" : pending || state.url ? "Opening secure payment…" : `Pay ${formatPrice(total)}`}
        </button>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
          You&apos;ll pay on Stripe&apos;s secure page by card, PayNow, Apple Pay or Google Pay. We never see your card details.
        </p>
      </aside>
    </form>
  );
}
