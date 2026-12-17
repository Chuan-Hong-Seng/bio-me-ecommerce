import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckCircle2, Clock, Package } from "lucide-react";
import { ClearCart } from "@/components/clear-cart";
import { getSession } from "@/lib/auth";
import { syncCheckoutSession } from "@/lib/checkout";
import { getPool } from "@/lib/db";
import { formatPrice } from "@/lib/store-config";

export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

async function Result({ searchParams }: { searchParams: PageProps<"/checkout/success">["searchParams"] }) {
  const session = await getSession();
  const { session_id } = await searchParams;
  if (typeof session_id !== "string" || !session_id.startsWith("cs_")) redirect(session ? "/account/orders" : "/");

  // Stripe sends the shopper here before (or instead of) the webhook, so check the payment now.
  const number = await syncCheckoutSession(session_id).catch(() => null);
  const { rows } = await getPool().query(
    // The Stripe session id is unguessable, so it also proves a guest placed this order.
    `SELECT order_number, payment_status, total::float AS total, shipping, user_id, guest_email, guest_token,
            (SELECT coalesce(sum(quantity), 0)::int FROM customer_order_item i WHERE i.order_id = o.id) AS items
       FROM customer_order o WHERE order_number = $1 AND stripe_session_id = $2`,
    [number, session_id],
  );
  const order = rows[0];
  if (!order || (order.user_id && order.user_id !== session?.user.id)) redirect(session ? "/account/orders" : "/");
  const email: string = order.guest_email ?? session?.user.email ?? "";
  const trackHref = order.guest_token ? `/orders/${order.order_number}?t=${order.guest_token}` : `/account/orders/${order.order_number}`;
  const paid = order.payment_status !== "unpaid";

  return (
    <div className="flex flex-col items-center gap-5 rounded-[28px] border border-line bg-white px-6 py-12 text-center md:px-12">
      {paid && <ClearCart />}
      <span className={`flex h-16 w-16 items-center justify-center rounded-full ${paid ? "bg-success-soft text-success" : "bg-sun/50 text-wine"}`}>
        {paid ? <CheckCircle2 className="h-8 w-8" strokeWidth={1.8} aria-hidden /> : <Clock className="h-8 w-8" strokeWidth={1.8} aria-hidden />}
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[28px] font-medium text-ink md:text-[36px]">{paid ? "Thank you! Your order is confirmed." : "We're confirming your payment"}</h1>
        <p className="mx-auto max-w-[460px] text-muted">
          {paid
            ? `We've received your payment and will pack your order soon. A receipt is on its way to ${email}.`
            : "Some payment methods take a moment. We'll confirm your order as soon as Stripe lets us know."}
        </p>
      </div>
      <dl className="grid w-full max-w-[420px] grid-cols-2 gap-3 rounded-2xl bg-blush-soft p-4 text-left text-sm">
        <div>
          <dt className="text-muted">Order number</dt>
          <dd className="font-semibold text-ink">{order.order_number}</dd>
        </div>
        <div>
          <dt className="text-muted">Total</dt>
          <dd className="font-semibold text-ink">{formatPrice(order.total)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted">Delivering to</dt>
          <dd className="text-ink">
            {[order.shipping?.address, order.shipping?.unit, `Singapore ${order.shipping?.postalCode}`].filter(Boolean).join(", ")}
          </dd>
        </div>
      </dl>
      {order.guest_token && (
        <p className="max-w-[460px] rounded-xl bg-blush-soft px-4 py-3 text-[13px] text-ink-soft">
          Bookmark the tracking page: it&apos;s the only way to see this order without an account. Next time, sign up with {email} to keep all your orders in one place.
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Link href={trackHref} className="press inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-6 font-semibold text-white hover:bg-berry-deep">
          <Package className="h-4 w-4" aria-hidden />
          {order.guest_token ? "Track this order" : "View my order"}
        </Link>
        <Link href="/shop" className="inline-flex h-12 items-center rounded-pill border border-line px-6 font-semibold text-ink hover:border-ink">
          Keep shopping
        </Link>
      </div>
    </div>
  );
}

export default function SuccessPage(props: PageProps<"/checkout/success">) {
  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 pt-10 pb-24 sm:px-6 md:pt-16">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-blush-soft" />}>
        <Result searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
