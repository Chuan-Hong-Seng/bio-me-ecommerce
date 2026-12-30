"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Loader2, Lock, MapPin, Truck } from "lucide-react";
import { startCheckout, type CheckoutState } from "@/app/checkout/actions";
import { useCartLines, usePromoCode } from "@/lib/cart";
import { checkCode, parsePromo, pricing, todaySG } from "@/lib/promotions";
import { normalizePhone, phoneCountries, phoneCountry } from "@/lib/phone";
import { deliveryCountry, tidyPostcode, type DeliveryCountry } from "@/lib/countries";
import { normalizeUnit } from "@/lib/sg-address";
import { formatPrice } from "@/lib/store-config";
import { useCatalog } from "./catalog-provider";
import { checkoutDeliveryNote, quoteOrderDelivery, rateFor, shippingCountries } from "@/lib/delivery-rules";
import { parcelGrams } from "@/lib/parcel";
import { StripeMark } from "./stripe-mark";

type Defaults = { name: string; email: string; phone: string; phoneCountry: string; address: string; unit: string; city: string; postalCode: string; country: string };

/** Underlined inputs, like a printed form. */
const field =
  "h-12 w-full border-0 border-b border-ink/20 bg-transparent px-0 text-[15px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink disabled:text-faint";

function Field({ label, children, hint, error, optional, className = "" }: { label: string; children: React.ReactNode; hint?: React.ReactNode; error?: string; optional?: boolean; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-xs tracking-[0.04em] text-muted">
        {label}
        {optional && <span className="text-faint"> (optional)</span>}
      </span>
      {children}
      {error ? <span className="pt-1 text-xs text-danger">{error}</span> : hint && <span className="pt-1 text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Heading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h2 className="text-[22px] font-medium tracking-[-0.01em] text-ink md:text-[26px]">{children}</h2>
      {aside}
    </div>
  );
}

type Lookup = { state: "idle" | "loading" | "found" | "missing" | "off"; building?: string };

/**
 * Country, postcode and street. In Singapore the postal code fills in the street (OneMap);
 * elsewhere the shopper types the city and street, and the postcode is checked for that country.
 */
function AddressFields({
  defaults,
  autofill: autofillSG,
  country,
  countries,
  onCountry,
}: {
  defaults: Defaults;
  autofill: boolean;
  country: DeliveryCountry;
  /** Countries we deliver to (Admin → Delivery). */
  countries: DeliveryCountry[];
  onCountry: (c: DeliveryCountry) => void;
}) {
  const sg = country.code === "SG";
  const autofill = autofillSG && sg;
  const [postal, setPostal] = useState(defaults.postalCode);
  const [city, setCity] = useState(defaults.city);
  const [address, setAddress] = useState(defaults.address);
  const [unit, setUnit] = useState(defaults.unit);
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });
  // The street we last filled in; a street the shopper typed is never overwritten.
  const filled = useRef<string | null>(null);

  useEffect(() => {
    if (!autofill || !/^\d{6}$/.test(postal) || postal === defaults.postalCode) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLookup({ state: "loading" });
      try {
        const res = await fetch(`/api/postal-code/${postal}`, { signal: ctrl.signal });
        if (res.status === 404) return setLookup({ state: "missing" });
        if (!res.ok) return setLookup({ state: "off" });
        const a = (await res.json()) as { address: string; building: string };
        setLookup({ state: "found", building: a.building });
        setAddress((cur) => {
          if (cur.trim() && cur !== filled.current) return cur;
          filled.current = a.address;
          return a.address;
        });
      } catch {
        if (!ctrl.signal.aborted) setLookup({ state: "off" });
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [postal, defaults.postalCode, autofill]);


  return (
    <>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <Field label="Country">
          <span className="relative">
            <select
              name="country"
              autoComplete="country"
              value={country.code}
              onChange={(e) => {
                onCountry(deliveryCountry(e.target.value));
                setLookup({ state: "idle" });
              }}
              className={`${field} cursor-pointer appearance-none pr-6`}
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-0 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          </span>
        </Field>
        <Field
          label={country.label}
          hint={
            lookup.state === "loading" ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                Finding your address…
              </span>
            ) : lookup.state === "found" ? (
              <span className="inline-flex items-center gap-1.5 text-success">
                <Check className="h-3.5 w-3.5" aria-hidden />
                Address found{lookup.building ? `: ${lookup.building}` : ""}. Check it below.
              </span>
            ) : lookup.state === "missing" ? (
              "We couldn't find this postal code. Please check it, or type your address below."
            ) : autofill && lookup.state !== "off" ? (
              "Enter your 6-digit postal code and we'll fill in the street."
            ) : !sg ? (
              `${country.rule}, e.g. ${country.example}`
            ) : undefined
          }
        >
          <span className="relative">
            <input
              name="postalCode"
              required
              inputMode={country.code === "BN" ? "text" : "numeric"}
              autoComplete="postal-code"
              maxLength={8}
              placeholder={country.example}
              value={postal}
              onChange={(e) => {
                const v = tidyPostcode(e.target.value);
                setPostal(country.code === "BN" ? v.replace(/[^A-Z0-9]/g, "").slice(0, 6) : v.replace(/\D/g, "").slice(0, 6));
                setLookup({ state: "idle" });
              }}
              className={`${field} tracking-[0.08em]`}
            />
            <MapPin className="pointer-events-none absolute top-1/2 right-0 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
          </span>
        </Field>
      </div>
      {!sg && (
        <Field label="City">
          <input name="city" required autoComplete="address-level2" placeholder="e.g. Kuala Lumpur" value={city} maxLength={80} onChange={(e) => setCity(e.target.value)} className={field} />
        </Field>
      )}
      <Field label="Address 1" hint={sg ? "Block and street" : "House number and street"}>
        <input
          name="address"
          required
          autoComplete="address-line1"
          placeholder={sg ? "123 Tampines Street 11" : "12 Jalan Ampang"}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className={field}
        />
      </Field>
      <Field label="Address 2" optional hint={sg ? "Unit number, floor or building, e.g. #05-67" : "Unit, floor, building or area"}>
        <input
          name="unit"
          autoComplete="address-line2"
          placeholder={sg ? "#05-67" : "Unit 5-3"}
          value={unit}
          maxLength={100}
          onChange={(e) => setUnit(e.target.value)}
          onBlur={(e) => {
            // Tidy Singapore "05-67" into "#05-67"; anything else stays as typed.
            const n = sg ? normalizeUnit(e.currentTarget.value) : null;
            if (n) setUnit(n);
          }}
          className={field}
        />
      </Field>
    </>
  );
}

/** Country code dropdown (Singapore first), then the local number, checked for that country. */
function PhoneField({ defaultValue, defaultCountry }: { defaultValue: string; defaultCountry: string }) {
  const [country, setCountry] = useState(phoneCountry(defaultCountry));
  const [value, setValue] = useState(defaultValue);
  const [touched, setTouched] = useState(false);
  const bad = touched && value.trim() !== "" && normalizePhone(value, country.code) === null;
  const tidy = (raw: string, code: string) => {
    const n = normalizePhone(raw, code);
    if (n) setValue(n.slice(n.indexOf(" ") + 1));
  };
  return (
    <Field label="Phone" error={bad ? `Enter a ${country.name} number: ${country.rule}.` : undefined} hint="For the courier, if they can't find you.">
      <span className={`flex h-12 items-center gap-3 border-b transition-colors focus-within:border-ink ${bad ? "border-danger" : "border-ink/20"}`}>
        {/* The closed box shows just the flag and code; the open list names each country. */}
        <span className="relative flex h-full shrink-0 items-center gap-1.5 text-[15px] text-ink">
          <span aria-hidden>{country.flag}</span>+{country.dial}
          <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden />
          <select
            name="phoneCountry"
            aria-label="Country code"
            value={country.code}
            onChange={(e) => {
              const next = phoneCountry(e.target.value);
              setCountry(next);
              tidy(value, next.code);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
          >
            {phoneCountries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} +{c.dial} {c.name}
              </option>
            ))}
          </select>
        </span>
        <input
          name="phone"
          required
          type="tel"
          autoComplete="tel-national"
          inputMode="numeric"
          placeholder={country.example}
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^\d\s+-]/g, "").slice(0, 18))}
          onBlur={(e) => {
            setTouched(true);
            tidy(e.currentTarget.value, country.code);
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] tracking-[0.04em] text-ink outline-none placeholder:text-faint"
        />
      </span>
    </Field>
  );
}

/** Saved full name split at the last space, for the first and last name fields. */
function splitName(name: string) {
  const n = name.trim();
  const i = n.lastIndexOf(" ");
  return i > 0 ? { first: n.slice(0, i), last: n.slice(i + 1) } : { first: n, last: "" };
}

export function CheckoutForm({ defaults, cancelled, autofill = false, guest = false }: { defaults: Defaults; cancelled?: string; autofill?: boolean; guest?: boolean }) {
  const lines = useCartLines();
  const promoRaw = usePromoCode();
  const { getProduct, delivery: deliverySettings, today } = useCatalog();
  // Only countries turned on in Admin → Delivery; a saved address elsewhere starts on Singapore.
  const countries = shippingCountries(deliverySettings);
  const [country, setCountry] = useState(() => countries.find((c) => c.code === defaults.country) ?? countries[0]);
  const rate = rateFor(deliverySettings, country.code) ?? deliverySettings;
  const [state, action, pending] = useActionState<CheckoutState, FormData>(async (prev, data) => {
    const result = await startCheckout(prev, data);
    // Hand off to Stripe; the cart is cleared on the success page.
    if (result.url) window.location.assign(result.url);
    return result;
  }, {});

  const { first, last } = splitName(defaults.name);
  const rows = Object.entries(lines)
    .map(([slug, qty]) => ({ product: getProduct(slug), qty }))
    .filter((r) => !!r.product)
    .map((r) => ({ ...r, product: r.product!, ...pricing(r.product!, today) }));
  const priced = rows.length > 0 && rows.every((r) => r.current !== null);
  const subtotal = priced ? rows.reduce((t, r) => t + (r.current ?? 0) * r.qty, 0) : null;
  const promo = parsePromo(promoRaw);
  const code = promo ? checkCode(promo, subtotal, todaySG()) : null;
  const discount = code?.ok ? (code.discount ?? 0) : 0;
  const grams = parcelGrams(rows.map((r) => ({ product: r.product, qty: r.qty })));
  const quote = subtotal === null ? null : quoteOrderDelivery(country.code, Math.max(0, subtotal - discount), grams, deliverySettings);
  const deliveryError = quote && "error" in quote ? quote.error : null;
  const delivery = quote && !("error" in quote) ? quote.fee : null;
  const eta = quote && !("error" in quote) ? quote.eta : rate.eta;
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
    <form
      // Submitted by hand rather than through action={…}: React resets a form after its action runs,
      // which would wipe the name, email and dropdowns whenever the server sends back an error.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      <input type="hidden" name="cart" value={JSON.stringify(lines)} />
      <input type="hidden" name="promo" value={code?.ok ? code.promo.code : ""} />

      <section className="flex flex-col gap-10 rounded-[28px] border border-line bg-white p-5 md:gap-12 md:p-10">
        {cancelled && (
          <p role="status" className="rounded-xl bg-sun/40 px-4 py-3 text-sm text-ink">
            Payment for order {cancelled} wasn&apos;t completed. Your cart is still here, so you can try again.
          </p>
        )}

        {guest && (
          <div className="flex flex-col gap-3 rounded-2xl bg-blush-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex flex-col gap-0.5">
              <span className="text-[15px] font-medium text-ink">Checking out as a guest</span>
              <span className="text-xs text-muted">Have an account? Sign in to use your saved address and see this order in My Account.</span>
            </span>
            <Link href="/sign-in?next=/checkout" className="inline-flex h-10 shrink-0 items-center justify-center rounded-pill border border-ink/20 bg-white px-5 text-[13px] font-semibold text-ink hover:border-ink">
              Sign in
            </Link>
          </div>
        )}

        <div className="flex flex-col gap-6">
          <Heading>Contact information</Heading>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <PhoneField defaultValue={defaults.phone} defaultCountry={defaults.phoneCountry} />
            <Field label="Email" hint="Your receipt and order updates go here.">
              {guest ? (
                <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
              ) : (
                <input value={defaults.email} readOnly tabIndex={-1} className={`${field} cursor-default text-ink-soft`} />
              )}
            </Field>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <Heading aside={<span className="text-xs text-muted">{[country.code === "SG" ? checkoutDeliveryNote(rate, formatPrice) : delivery === null ? null : `${formatPrice(delivery)} delivery`, eta].filter(Boolean).join(" · ")}</span>}>Delivery address</Heading>
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            <Field label="First name">
              <input name="firstName" required autoComplete="given-name" defaultValue={first} className={field} />
            </Field>
            <Field label="Last name">
              <input name="lastName" autoComplete="family-name" defaultValue={last} className={field} />
            </Field>
          </div>
          <AddressFields defaults={defaults} autofill={autofill} country={country} countries={countries} onCountry={setCountry} />
          {!guest && (
            <label className="flex w-fit items-center gap-2.5 text-sm text-ink-soft">
              <input type="checkbox" name="save" defaultChecked className="h-4 w-4 accent-[var(--color-berry)]" />
              Save these details for next time
            </label>
          )}
        </div>

        <Link href="/cart" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to cart
        </Link>
      </section>

      <aside className="flex min-w-0 flex-col">
        <div className="flex flex-col gap-6 rounded-[28px] bg-[#f1f0e9] p-4 sm:p-6 md:p-8">
          <h2 className="px-1 text-[20px] font-medium tracking-[-0.01em] text-ink md:text-[22px]">Order summary</h2>
          <ul className="flex flex-col gap-3">
            {rows.map(({ product: p, qty, current, regular, onSale }) => {
              const specs = [
                { label: "Size", value: p.size },
                { label: "Format", value: p.format },
                { label: "Flavour", value: p.flavour },
                { label: "Qty", value: String(qty) },
              ].filter((x) => x.value);
              return (
                <li key={p.slug} className="flex flex-col gap-4 rounded-2xl bg-white p-4">
                  <div className="flex gap-4">
                    <Link href={`/products/${p.slug}`} className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl bg-blush-soft sm:w-28">
                      <Image src={p.images.card} alt="" fill sizes="112px" className="object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-3">
                      <Link href={`/products/${p.slug}`} className="text-[15px] leading-snug font-medium text-ink hover:underline">
                        {p.name}
                      </Link>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                        {specs.map((x) => (
                          <div key={x.label} className="flex min-w-0 flex-col">
                            <dt className="text-[11px] text-muted">{x.label}</dt>
                            <dd className="text-[13px] leading-snug text-ink">{x.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                  <div className="flex items-baseline justify-end gap-2 border-t border-line-soft pt-3">
                    {onSale && regular !== null && <s className="text-xs text-faint tabular-nums">{formatPrice(regular * qty)}</s>}
                    <span className="text-[15px] font-medium text-ink tabular-nums">{formatPrice(current === null ? null : current * qty)}</span>
                  </div>
                </li>
              );
            })}
          </ul>

          <dl className="flex flex-col gap-3 px-1 text-[15px] text-ink-soft">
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
              <dt>Delivery{country.code !== "SG" && ` to ${country.name}`}</dt>
              <dd className="tabular-nums">{delivery === null ? "—" : formatPrice(delivery)}</dd>
            </div>
            {country.code !== "SG" && grams > 0 && (
              <p className="-mt-1 text-xs text-muted">Parcel about {(grams / 1000).toFixed(2)} kg, including packaging.</p>
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-ink/10 pt-5 text-ink">
              <dt className="text-[18px] font-medium md:text-[20px]">Grand total</dt>
              <dd className="text-[20px] font-medium tabular-nums md:text-[22px]">{formatPrice(total)}</dd>
            </div>
          </dl>

          {(state.error || deliveryError) && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {state.error || deliveryError}
            </p>
          )}
          <button
            type="submit"
            disabled={pending || !priced || !!state.url || !!deliveryError}
            className="press inline-flex h-[54px] items-center justify-center gap-2 rounded-pill bg-berry font-semibold text-white transition-colors hover:bg-berry-deep disabled:cursor-not-allowed disabled:bg-faint"
          >
            <Lock className="h-4 w-4" aria-hidden />
            {!priced ? "Prices coming soon" : pending || state.url ? "Opening secure payment…" : `Continue to payment · ${formatPrice(total)}`}
          </button>
          <p className="px-1 text-center text-xs leading-relaxed text-muted">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="text-ink underline underline-offset-2">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-ink underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <ul className="mt-2 flex flex-col divide-y divide-line px-2">
          <li className="flex items-center gap-4 py-5">
            <StripeMark className="h-9 w-9 rounded-lg" />
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] text-ink">Secure payment with Stripe</span>
              <span className="text-xs text-muted">Card, PayNow, Apple Pay or Google Pay. We never see your card details.</span>
            </span>
          </li>
          <li className="flex items-center gap-4 py-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-ink">
              <Truck className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] text-ink">Tracked delivery</span>
              <span className="text-xs text-muted">{delivery === 0 ? "Free delivery." : `${formatPrice(delivery ?? rate.fee)} delivery.`}{eta && ` Arrives in ${eta}.`} {guest ? "We give you a link to track your order." : "Track your order from My Account."}</span>
            </span>
          </li>
        </ul>
      </aside>
    </form>
  );
}
