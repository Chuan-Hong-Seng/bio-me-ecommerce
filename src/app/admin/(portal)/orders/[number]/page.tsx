import Link from "next/link";
import { placeLine } from "@/lib/sg-address";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Check, ChevronLeft, CreditCard, ExternalLink, Mail, MapPin, MessageSquare, Package, PackageCheck, Phone, Receipt, ScrollText, Tag, Truck, UserRound, X } from "lucide-react";
import { Card, PaymentBadge, StatusBadge, TableSkeleton, UserAvatar, money, sgDate } from "@/components/admin/admin-ui";
import { OrderNote, OrderStatusActions, PaymentControls, StripeRefund } from "@/components/admin/order-controls";
import { requireAdmin } from "@/lib/admin-data";
import { getOrder, type OrderDetail } from "@/lib/order-data";
import { orderSteps, statusMessage } from "@/lib/order-status";
import { stripeDashboardUrl } from "@/lib/stripe";

export const metadata = { title: "Order" };

const contact =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white text-[13px] text-ink transition-colors hover:border-ink hover:bg-blush-soft";

function Section({ title, icon: Icon, children, action }: { title: string; icon: React.ElementType; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Card className="p-5 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 text-[15px] font-medium text-ink">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-berry-deep">
            <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          </span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

const stepInfo = {
  pending: { label: "Placed", icon: Receipt },
  confirmed: { label: "Confirmed", icon: Check },
  shipped: { label: "Shipped", icon: Truck },
  delivered: { label: "Delivered", icon: PackageCheck },
} as const;

/** When the order last reached each step, from its history. */
function reachedAt(o: OrderDetail, s: (typeof orderSteps)[number]) {
  if (s === "pending") return o.createdAt;
  const e = o.events.find((ev) => ev.kind === "status" && ev.message.startsWith(statusMessage[s]));
  return e?.at ?? (s === "confirmed" ? o.paidAt : null);
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleString("en-SG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Singapore" });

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
        const { label, icon: Icon } = stepInfo[s as keyof typeof stepInfo];
        const when = done ? reachedAt(order, s) : null;
        return (
          <li key={s} className="relative flex flex-col items-center gap-1.5 text-center">
            {i > 0 && <span aria-hidden className={`absolute top-5 right-1/2 h-0.5 w-full -translate-y-1/2 ${i <= at ? "bg-berry-deep" : "bg-line"}`} />}
            <span
              className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${
                done ? "bg-berry-deep text-white" : "border-2 border-dashed border-line bg-white text-faint"
              } ${i === at ? "ring-[6px] ring-berry-deep/12" : ""}`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
            </span>
            <span className={`mt-1 text-[13px] ${i === at ? "font-semibold text-ink" : done ? "font-medium text-ink-soft" : "text-faint"}`}>{label}</span>
            <span className="text-[11px] text-muted tabular-nums">{when ? shortDate(when) : i === at + 1 ? "Next step" : "\u00a0"}</span>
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
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-[13px] text-muted">{label}</dt>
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
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line-soft bg-gradient-to-b from-blush-soft to-white px-5 pt-5 pb-5 md:px-7 md:pt-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-[-0.01em] text-ink md:text-[26px]">Order {o.number}</h1>
              <StatusBadge status={o.status} />
              <PaymentBadge status={o.paymentStatus} />
            </div>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                {sgDate(o.createdAt, true)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5" aria-hidden />
                {itemCount} item{itemCount === 1 ? "" : "s"}
              </span>
              <span className="font-semibold text-ink tabular-nums">{money(o.total)}</span>
            </p>
          </div>
          <OrderStatusActions
            number={o.number}
            status={o.status}
            unpaid={o.paymentStatus !== "paid"}
            awaitingPayment={o.paymentMethod === "Stripe" && o.paymentStatus === "unpaid" && o.status === "pending"}
          />
        </div>
        <div className="px-5 pt-6 pb-5 md:px-10">
          <Progress order={o} />
        </div>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title="Items" icon={Package}>
            <ul className="flex flex-col gap-2">
              {o.items.map((i) => (
                <li key={i.slug} className="flex items-center gap-4 rounded-xl border border-line-soft p-2.5 pr-4">
                  <span className="relative shrink-0">
                    {i.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- product photos can live on any host
                      <img src={i.image} alt="" className="h-16 w-16 rounded-lg bg-blush-soft object-cover" />
                    ) : (
                      <span className="flex h-16 w-16 items-center justify-center rounded-lg bg-blush-soft text-faint">
                        <Package className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                      </span>
                    )}
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-berry-deep px-1 text-[11px] font-semibold text-white ring-2 ring-white tabular-nums">
                      {i.quantity}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link href={`/admin/products/${i.productId}`} className="block truncate text-sm font-medium text-ink hover:text-berry">
                        {i.name}
                      </Link>
                    ) : (
                      <span className="block truncate text-sm font-medium text-ink">{i.name}</span>
                    )}
                    <span className="mt-0.5 block text-xs text-muted tabular-nums">
                      {money(i.unitPrice)} × {i.quantity}
                    </span>
                  </span>
                  <span className="text-sm font-semibold text-ink tabular-nums">{money(i.quantity * i.unitPrice)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 rounded-xl bg-blush-soft/70 px-4 py-2">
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
              <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3 pb-1.5">
                <dt className="text-sm font-semibold text-ink">Total</dt>
                <dd className="text-xl font-semibold text-ink tabular-nums">{money(o.total)}</dd>
              </div>
            </dl>
          </Section>

          <Section title="Staff note" icon={MessageSquare}>
            <OrderNote number={o.number} note={o.adminNote} />
          </Section>

          <Section title="Activity" icon={ScrollText}>
            <ol className="relative flex flex-col gap-5 before:absolute before:top-3 before:bottom-3 before:left-[15px] before:w-px before:bg-line">
              {o.events.map((e, idx) => {
                const Icon = eventIcon[e.kind] ?? ScrollText;
                return (
                  <li key={e.id} className="relative flex gap-3">
                    <span
                      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        idx === 0 ? "bg-berry-deep text-white ring-4 ring-berry-deep/10" : "border border-line bg-white text-ink-soft"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                    </span>
                    <span className="min-w-0 pt-1">
                      <span className={`block text-[13px] ${idx === 0 ? "font-medium text-ink" : "text-ink-soft"}`}>{e.message}</span>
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
                <Link href={`/admin/customers/${o.customer.id}`} className="text-xs text-berry hover:text-ink hover:underline">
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
                <span className="block truncate text-sm font-medium text-ink">{o.customer.name || "No name"}</span>
                <span className="block truncate text-xs text-muted">{o.customer.email}</span>
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={`mailto:${o.customer.email}?subject=${encodeURIComponent(`Your BioMe order ${o.number}`)}`} className={contact}>
                <Mail className="h-3.5 w-3.5" aria-hidden />
                Email
              </a>
              {o.shipping.phone ? (
                <a href={`tel:${o.shipping.phone.replace(/\s/g, "")}`} className={contact}>
                  <Phone className="h-3.5 w-3.5" aria-hidden />
                  Call
                </a>
              ) : (
                <span className={`${contact} pointer-events-none opacity-50`}>
                  <Phone className="h-3.5 w-3.5" aria-hidden />
                  No phone
                </span>
              )}
            </div>
            <p className="mt-3 rounded-lg bg-blush-soft/70 px-3 py-2 text-center text-xs text-ink-soft">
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
            <div className="rounded-xl border border-dashed border-line bg-blush-soft/50 p-4 text-[13px] leading-relaxed text-ink-soft">
              <span className="mb-1 block text-sm font-medium text-ink">{[o.shipping.title, o.shipping.name || o.customer.name].filter(Boolean).join(" ")}</span>
              {o.shipping.address && (
                <span className="flex items-start gap-2">
                  <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
                  <span>
                    {o.shipping.address}
                    {o.shipping.unit && <b className="font-medium text-ink">, {o.shipping.unit}</b>}
                    {o.shipping.postalCode && <span className="block font-medium text-ink">{placeLine(o.shipping)}</span>}
                  </span>
                </span>
              )}
              {o.shipping.phone && (
                <span className="mt-1.5 flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
                  {o.shipping.phone}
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
