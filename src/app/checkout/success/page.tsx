import type { Metadata } from "next";
import { placeLine } from "@/lib/sg-address";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Check, Clock, CreditCard, Mail, MapPin, Package, PackageCheck, Truck, type LucideIcon } from "lucide-react";
import { ClearCart } from "@/components/clear-cart";
import { OrderItemRow } from "@/components/account/order-item-row";
import { getGuestOrder, getOrder } from "@/lib/account-data";
import { getSession } from "@/lib/auth";
import { syncCheckoutSession } from "@/lib/checkout";
import { getPool } from "@/lib/db";
import { formatPrice } from "@/lib/store-config";

export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

const steps: { label: string; icon: LucideIcon }[] = [
  { label: "Order placed", icon: Check },
  { label: "Packing", icon: Package },
  { label: "Shipped", icon: Truck },
  { label: "Delivered", icon: PackageCheck },
];

async function Result({ searchParams }: { searchParams: PageProps<"/checkout/success">["searchParams"] }) {
  const session = await getSession();
  const { session_id } = await searchParams;
  if (typeof session_id !== "string" || !session_id.startsWith("cs_")) redirect(session ? "/account/orders" : "/");

  // Stripe sends the shopper here before (or instead of) the webhook, so check the payment now.
  const number = await syncCheckoutSession(session_id).catch(() => null);
  const { rows } = await getPool().query(
    // The Stripe session id is unguessable, so it also proves a guest placed this order.
    `SELECT order_number, user_id, guest_email, guest_token FROM customer_order WHERE order_number = $1 AND stripe_session_id = $2`,
    [number, session_id],
  );
  const row = rows[0];
  if (!row || (row.user_id && row.user_id !== session?.user.id)) redirect(session ? "/account/orders" : "/");
  const order = row.guest_token ? await getGuestOrder(row.guest_token, row.order_number) : await getOrder(row.user_id, row.order_number);
  if (!order) redirect(session ? "/account/orders" : "/");

  const email: string = row.guest_email ?? session?.user.email ?? "";
  const trackHref = row.guest_token ? `/orders/${order.number}?t=${row.guest_token}` : `/account/orders/${order.number}`;
  const paid = order.paymentStatus !== "unpaid";
  const firstName = order.shipping?.name?.trim().split(/\s+/)[0];
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);
  const s = order.shipping;
  const placed = new Date(order.createdAt).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      {paid && <ClearCart />}

      {/* Hero */}
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-white shadow-card">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-mint/70 to-transparent" />
        <div className="relative flex flex-col items-center gap-4 px-6 pt-10 pb-8 text-center md:px-12 md:pt-12">
          <span className="relative flex h-20 w-20 items-center justify-center">
            {paid && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-success/15 [animation-iteration-count:2]" />}
            <span className={`relative flex h-20 w-20 items-center justify-center rounded-full ring-8 ${paid ? "bg-success text-white ring-success-soft" : "bg-sun text-wine ring-sun/40"}`}>
              {paid ? <Check className="h-9 w-9" strokeWidth={2.4} aria-hidden /> : <Clock className="h-9 w-9" strokeWidth={2} aria-hidden />}
            </span>
          </span>
          <p className="font-display text-xs font-medium tracking-[0.18em] text-mint-deep">
            ORDER {order.number} · {paid ? "PAID" : "PAYMENT PENDING"}
          </p>
          <h1 className="font-serif text-[30px] font-medium leading-tight text-ink md:text-[40px]">
            {paid ? <>Thank you{firstName ? `, ${firstName}` : ""}!</> : "We're confirming your payment"}
          </h1>
          <p className="max-w-[480px] text-muted">
            {paid
              ? "Your order is confirmed and we'll start packing it soon. We'll email you when it ships."
              : "Some payment methods take a moment. We'll confirm your order as soon as Stripe lets us know."}
          </p>

          {/* Progress */}
          <ol className="mt-4 grid w-full max-w-[560px] grid-cols-4">
            {steps.map(({ label, icon: Icon }, i) => {
              const done = i === 0 && paid;
              return (
                <li key={label} className="relative flex flex-col items-center gap-2">
                  {i > 0 && <span aria-hidden className={`absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2 ${i === 1 && paid ? "bg-success" : "bg-line"}`} />}
                  <span
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                      done ? "border-success bg-success text-white" : i === 1 && paid ? "border-success bg-white text-success" : "border-line bg-white text-faint"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
                  </span>
                  <span className={`text-xs font-medium sm:text-[13px] ${done || (i === 1 && paid) ? "text-ink" : "text-faint"}`}>{label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="relative grid gap-px border-t border-line-soft bg-line-soft grid-cols-3">
          <Fact label="Order number" value={order.number} />
          <Fact label="Date" value={placed} />
          <Fact label="Total" value={formatPrice(order.total)} strong />
        </div>
      </section>

      {/* Items + summary */}
      <section className="rounded-[28px] border border-line bg-white p-6 md:p-8">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-xl font-medium text-ink">Your order</h2>
          <span className="text-sm text-muted">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </span>
        </div>
        <ul className="mt-2 divide-y divide-line-soft">
          {order.items.map((i) => (
            <OrderItemRow key={i.slug} item={i} />
          ))}
        </ul>
        <dl className="mt-2 flex flex-col gap-2 border-t border-line-soft pt-4 text-sm">
          <Row label="Subtotal" value={formatPrice(order.subtotal)} />
          {order.discount > 0 && <Row label={`Discount${order.promoCode ? ` (${order.promoCode})` : ""}`} value={`−${formatPrice(order.discount)}`} accent />}
          <Row label="Delivery" value={order.deliveryFee > 0 ? formatPrice(order.deliveryFee) : "Free"} />
          <div className="mt-2 flex items-baseline justify-between border-t border-line-soft pt-3">
            <dt className="font-semibold text-ink">Total paid</dt>
            <dd className="font-serif text-2xl font-medium text-ink">{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </section>

      {/* Delivery, payment, receipt */}
      <section className="grid gap-4 sm:grid-cols-2">
        <InfoCard icon={MapPin} title="Delivering to">
          {s?.name && <span className="font-medium text-ink">{s.name}</span>}
          <span>{[s?.address, s?.unit].filter(Boolean).join(", ")}</span>
          <span>{placeLine(s ?? {})}</span>
          {s?.phone && <span>{s.phone}</span>}
        </InfoCard>
        <div className="flex flex-col gap-4">
          <InfoCard icon={Mail} title="Receipt sent to">
            <span className="break-all">{email}</span>
          </InfoCard>
          {order.card?.last4 && (
            <InfoCard icon={CreditCard} title="Paid with">
              <span>
                <span className="capitalize">{order.card.brand ?? "Card"}</span> ending {order.card.last4}
              </span>
            </InfoCard>
          )}
        </div>
      </section>

      {row.guest_token && (
        <p className="flex gap-3 rounded-2xl border border-sun bg-tint-gold px-5 py-4 text-sm text-ink-soft">
          <Package className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden />
          <span>
            <strong className="font-semibold text-ink">Bookmark your tracking page.</strong> It&apos;s the only way to see this order without an account. Next time, sign up with{" "}
            {email} to keep all your orders in one place.
          </span>
        </p>
      )}

      <div className="flex flex-col-reverse justify-center gap-3 sm:flex-row">
        <Link href="/shop" className="inline-flex h-12 items-center justify-center rounded-pill border border-line bg-white px-7 font-semibold text-ink hover:border-ink">
          Keep shopping
        </Link>
        <Link href={trackHref} className="press inline-flex h-12 items-center justify-center gap-2 rounded-pill bg-berry px-7 font-semibold text-white hover:bg-berry-deep">
          <Package className="h-4 w-4" aria-hidden />
          {row.guest_token ? "Track this order" : "View my order"}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </>
  );
}

function Fact({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-0.5 bg-blush-soft px-2 py-4 text-center">
      <span className="text-xs text-muted">{label}</span>
      <span className={`text-sm text-ink sm:text-base ${strong ? "font-serif font-medium sm:text-lg" : "font-semibold"}`}>{value}</span>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={accent ? "font-medium text-success" : "text-ink"}>{value}</dd>
    </div>
  );
}

function InfoCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 rounded-[22px] border border-line bg-white p-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint text-mint-deep">
        <Icon className="h-[18px] w-[18px]" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5 text-sm text-ink-soft">
        <span className="mb-0.5 font-display text-[11px] font-medium tracking-[0.16em] text-muted">{title.toUpperCase()}</span>
        {children}
      </div>
    </div>
  );
}

export default function SuccessPage(props: PageProps<"/checkout/success">) {
  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-4 pt-10 pb-24 sm:px-6 md:pt-14">
      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-[28px] bg-blush-soft" />}>
        <Result searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
