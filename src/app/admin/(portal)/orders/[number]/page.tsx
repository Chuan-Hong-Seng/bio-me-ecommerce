import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, ChevronLeft, CreditCard, ExternalLink, ImageOff, MapPin, MessageSquare, Package, Phone, Receipt, ScrollText, Tag, Truck, UserRound, X } from "lucide-react";
import { Card, PaymentBadge, StatusBadge, TableSkeleton, UserAvatar, money, sgDate } from "@/components/admin/admin-ui";
import { OrderNote, OrderStatusActions, PaymentControls, StripeRefund } from "@/components/admin/order-controls";
import { requireAdmin } from "@/lib/admin-data";
import { getOrder, type OrderDetail } from "@/lib/order-data";
import { orderSteps } from "@/lib/order-status";
import { stripeDashboardUrl } from "@/lib/stripe";

export const metadata = { title: "Order" };

function Section({ title, icon: Icon, children, action }: { title: string; icon: React.ElementType; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Card className="p-5 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blush text-berry">
            <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
          </span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

const stepLabel = { pending: "Placed", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered" } as const;

/** Placed → Confirmed → Shipped → Delivered, or a cancelled banner. */
function Progress({ order }: { order: OrderDetail }) {
  if (order.status === "cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger">
        <X className="h-4 w-4 shrink-0" aria-hidden />
        This order was cancelled. Reopen it to move it back to pending.
      </div>
    );
  }
  const at = orderSteps.indexOf(order.status);
  return (
    <ol className="grid grid-cols-4">
      {orderSteps.map((s, i) => {
        const done = i <= at;
        return (
          <li key={s} className="relative flex flex-col items-center gap-2 text-center">
            {i > 0 && <span aria-hidden className={`absolute top-4 right-1/2 h-0.5 w-full -translate-y-1/2 ${i <= at ? "bg-berry-deep" : "bg-line"}`} />}
            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                done ? "bg-berry-deep text-white" : "border-2 border-line bg-white text-muted"
              } ${i === at ? "ring-4 ring-berry-deep/15" : ""}`}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden /> : i + 1}
            </span>
            <span className={`text-xs ${i === at ? "font-medium text-ink" : done ? "text-ink-soft" : "text-muted"}`}>{stepLabel[s as keyof typeof stepLabel]}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** "Visa •••• 4242 (Apple Pay)", "PayNow", or what Stripe reported. */
function paidWith(o: OrderDetail) {
  const d = o.paymentDetails;
  if (!d) return <span className="text-muted">{o.paymentStatus === "unpaid" ? "Not paid yet" : "Stripe"}</span>;
  if (d.brand) {
    const wallet = d.wallet ? ` (${d.wallet.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())})` : "";
    return `${d.brand.charAt(0).toUpperCase()}${d.brand.slice(1)} •••• ${d.last4}${wallet}`;
  }
  return d.type === "paynow" ? "PayNow" : (d.type ?? "Stripe");
}

const eventIcon: Record<string, React.ElementType> = { placed: Receipt, status: Truck, payment: CreditCard, note: MessageSquare };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="shrink-0 text-xs text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-[13px] break-words text-ink">{children}</dd>
    </div>
  );
}

async function Order({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  await requireAdmin(`/admin/orders/${number}`);
  const o = await getOrder(decodeURIComponent(number));
  if (!o) notFound();
  const itemCount = o.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-xl font-semibold tracking-[0.01em] text-ink md:text-[22px]">{o.number}</h1>
            <StatusBadge status={o.status} />
            <PaymentBadge status={o.paymentStatus} />
          </div>
          <p className="text-[13px] text-muted">
            Placed {sgDate(o.createdAt, true)} · {itemCount} item{itemCount === 1 ? "" : "s"} · {money(o.total)}
          </p>
        </div>
        <OrderStatusActions
          number={o.number}
          status={o.status}
          unpaid={o.paymentStatus !== "paid"}
          awaitingPayment={o.paymentMethod === "Stripe" && o.paymentStatus === "unpaid" && o.status === "pending"}
        />
      </div>

      <Card className="px-5 py-5 md:px-8">
        <Progress order={o} />
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title="Items" icon={Package}>
            <ul className="divide-y divide-line-soft">
              {o.items.map((i) => (
                <li key={i.slug} className="flex items-center gap-3.5 py-3 first:pt-0">
                  {i.image?.startsWith("/") ? (
                    <Image src={i.image} alt="" width={52} height={52} className="h-13 w-13 shrink-0 rounded-lg border border-line-soft object-contain p-0.5" />
                  ) : (
                    <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-lg bg-blush text-faint">
                      <ImageOff className="h-4 w-4" aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link href={`/admin/products/${i.productId}`} className="block truncate text-[13px] font-medium text-ink hover:text-berry">
                        {i.name}
                      </Link>
                    ) : (
                      <span className="block truncate text-[13px] font-medium text-ink">{i.name}</span>
                    )}
                    <span className="block text-xs text-muted tabular-nums">
                      {i.quantity} × {money(i.unitPrice)}
                    </span>
                  </span>
                  <span className="text-[13px] font-medium text-ink tabular-nums">{money(i.quantity * i.unitPrice)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 border-t border-line-soft pt-2">
              <Row label="Subtotal">
                <span className="tabular-nums">{money(o.subtotal)}</span>
              </Row>
              {o.discount > 0 && (
                <Row label={o.promoCode ? `Promo ${o.promoCode}` : "Discount"}>
                  <span className="inline-flex items-center gap-1.5 text-success tabular-nums">
                    <Tag className="h-3 w-3" aria-hidden />−{money(o.discount)}
                  </span>
                </Row>
              )}
              <Row label="Delivery">{o.deliveryFee ? <span className="tabular-nums">{money(o.deliveryFee)}</span> : <span className="text-success">Free</span>}</Row>
              <div className="mt-1 flex items-baseline justify-between border-t border-line-soft pt-3">
                <dt className="text-[13px] font-medium text-ink">Total</dt>
                <dd className="text-lg font-semibold text-ink tabular-nums">{money(o.total)}</dd>
              </div>
            </dl>
          </Section>

          <Section title="Staff note" icon={MessageSquare}>
            <OrderNote number={o.number} note={o.adminNote} />
          </Section>

          <Section title="Activity" icon={ScrollText}>
            <ol className="relative flex flex-col gap-4 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-line">
              {o.events.map((e) => {
                const Icon = eventIcon[e.kind] ?? ScrollText;
                return (
                  <li key={e.id} className="relative flex gap-3">
                    <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-white text-ink-soft">
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                    </span>
                    <span className="min-w-0 pt-0.5">
                      <span className="block text-[13px] text-ink">{e.message}</span>
                      <span className="block text-xs text-muted">
                        {sgDate(e.at, true)}
                        {e.actor ? ` · ${e.actor}` : e.kind === "placed" ? ` · ${o.customer.name || "Shopper"}` : ""}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section
            title="Customer"
            icon={UserRound}
            action={
              o.customer.id ? (
                <Link href={`/admin/users/${o.customer.id}`} className="text-xs text-berry hover:text-ink hover:underline">
                  View profile
                </Link>
              ) : (
                <span className="rounded-full bg-blush px-2 py-0.5 text-[11px] font-medium text-ink-soft">Guest checkout</span>
              )
            }
          >
            <div className="flex items-center gap-3">
              <UserAvatar name={o.customer.name} email={o.customer.email} image={o.customer.image} />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-ink">{o.customer.name || "No name"}</span>
                <a href={`mailto:${o.customer.email}`} className="block truncate text-xs text-muted hover:text-berry">
                  {o.customer.email}
                </a>
              </span>
            </div>
            <p className="mt-3 rounded-lg bg-blush-soft/70 px-3 py-2 text-xs text-ink-soft">
              {o.customer.id
                ? o.customerOrders === 1
                  ? "First order from this customer"
                  : `${o.customerOrders} orders from this customer`
                : o.customerOrders === 1
                  ? "Guest · first order from this email"
                  : `Guest · ${o.customerOrders} orders from this email`}
            </p>
          </Section>

          <Section title="Delivery" icon={Truck}>
            <div className="flex flex-col gap-2.5 text-[13px] text-ink">
              <span className="font-medium">{[o.shipping.title, o.shipping.name || o.customer.name].filter(Boolean).join(" ")}</span>
              {o.shipping.phone && (
                <a href={`tel:${o.shipping.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 text-ink-soft hover:text-berry">
                  <Phone className="h-3.5 w-3.5 text-muted" aria-hidden />
                  {o.shipping.phone}
                </a>
              )}
              {o.shipping.address && (
                <span className="inline-flex items-start gap-2 text-ink-soft">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
                  <span>
                    {o.shipping.address}
                    {o.shipping.unit && <b className="font-medium text-ink">, {o.shipping.unit}</b>}
                    {o.shipping.postalCode && <span className="block">Singapore {o.shipping.postalCode}</span>}
                  </span>
                </span>
              )}
            </div>
          </Section>

          <Section title="Payment" icon={CreditCard} action={<PaymentBadge status={o.paymentStatus} />}>
            {o.paymentMethod === "Stripe" ? (
              <>
                <dl className="mb-4 divide-y divide-line-soft">
                  <Row label="Paid with">{paidWith(o)}</Row>
                  <Row label="Amount">
                    <span className="font-medium tabular-nums">{money(o.total)}</span>
                  </Row>
                  {o.paidAt && <Row label="Received">{sgDate(o.paidAt, true)}</Row>}
                  {o.stripePaymentIntent && (
                    <Row label="Stripe">
                      <a href={stripeDashboardUrl(o.stripePaymentIntent)} target="_blank" className="inline-flex items-center gap-1 text-berry hover:underline">
                        View payment
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    </Row>
                  )}
                  {o.paymentDetails?.receiptUrl && (
                    <Row label="Receipt">
                      <a href={o.paymentDetails.receiptUrl} target="_blank" className="inline-flex items-center gap-1 text-berry hover:underline">
                        Stripe receipt
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    </Row>
                  )}
                </dl>
                {o.paymentStatus === "paid" && o.stripePaymentIntent && <StripeRefund number={o.number} total={money(o.total)} />}
                {o.paymentStatus === "unpaid" && (
                  <p className="rounded-lg bg-sun/40 px-3 py-2 text-xs text-ink">The shopper hasn&apos;t finished paying on Stripe yet. Unpaid checkouts are cancelled after 30 minutes.</p>
                )}
                {o.paymentStatus === "refunded" && <p className="rounded-lg bg-blush px-3 py-2 text-xs text-ink-soft">Refunded through Stripe.</p>}
              </>
            ) : (
              <>
                <dl className="mb-4 divide-y divide-line-soft">
                  <Row label="Method">{o.paymentMethod}</Row>
                  <Row label="Amount">
                    <span className="font-medium tabular-nums">{money(o.total)}</span>
                  </Row>
                  {o.paidAt && <Row label="Received">{sgDate(o.paidAt, true)}</Row>}
                  {o.paymentReference && (
                    <Row label="Reference">
                      <span className="font-mono text-xs">{o.paymentReference}</span>
                    </Row>
                  )}
                </dl>
                <PaymentControls number={o.number} status={o.paymentStatus} reference={o.paymentReference} />
              </>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}

export default function OrderPage({ params }: PageProps<"/admin/orders/[number]">) {
  return (
    <>
      <Link href="/admin/orders" className="-mb-2 inline-flex w-fit items-center gap-1 text-xs text-muted hover:text-ink">
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        Orders
      </Link>
      <Suspense fallback={<TableSkeleton />}>
        <Order params={params} />
      </Suspense>
    </>
  );
}
