import { Check, CreditCard, MapPin, Phone, Receipt, Tag, XCircle } from "lucide-react";
import { placeLine } from "@/lib/sg-address";
import { PaymentMethod } from "@/components/stripe-mark";
import { BuyAgain } from "./buy-again";
import { OrderItemRow } from "./order-item-row";
import type { OrderDetail, OrderStatus } from "@/lib/account-data";
import { formatPrice } from "@/lib/store-config";

const date = (d: string, withTime = false) =>
  new Date(d).toLocaleString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Singapore",
  });

const steps: { status: OrderStatus; label: string; text: string }[] = [
  { status: "pending", label: "Placed", text: "We received your order" },
  { status: "confirmed", label: "Confirmed", text: "Payment received, packing soon" },
  { status: "shipped", label: "Shipped", text: "On its way to you" },
  { status: "delivered", label: "Delivered", text: "Enjoy!" },
];

const statusLabel: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const statusTone: Record<OrderStatus, string> = {
  pending: "bg-blush text-ink-soft",
  confirmed: "bg-mint text-berry-deep",
  shipped: "bg-tint-sky text-navy",
  delivered: "bg-success-soft text-success",
  cancelled: "bg-danger-soft text-danger",
};

function Box({ title, icon: Icon, children }: { title: string; icon: typeof MapPin; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <h2 className="mb-4 flex items-center gap-2.5 text-[13px] font-medium tracking-[0.04em] text-ink uppercase">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blush-soft">
          <Icon className="h-3.5 w-3.5 text-berry" strokeWidth={1.9} aria-hidden />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Placed → cancelled, as a short vertical history. */
function CancelledNote({ order }: { order: OrderDetail }) {
  const money =
    order.paymentStatus === "refunded"
      ? "Your payment was refunded. It can take 5–10 business days to show on your statement."
      : order.paymentStatus === "paid"
        ? "You were charged for this order. We'll refund you; reach out if you have any questions."
        : "No payment was taken, so there's nothing to refund.";
  const events = [
    { label: "Order placed", at: order.createdAt, icon: Receipt, tone: "bg-blush text-ink-soft" },
    { label: "Order cancelled", at: order.reached.cancelled, icon: XCircle, tone: "bg-danger-soft text-danger" },
  ];
  return (
    <section className="grid gap-5 rounded-2xl border border-line bg-white p-5 md:grid-cols-[1fr_auto] md:items-center md:p-6">
      <ol className="flex flex-col">
        {events.map((e, i) => (
          <li key={e.label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < events.length - 1 && <span aria-hidden className="absolute top-8 bottom-1 left-[15px] w-px bg-line" />}
            <span className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${e.tone}`}>
              <e.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </span>
            <span className="flex flex-col pt-1">
              <span className="text-[13px] font-medium text-ink">{e.label}</span>
              {e.at && <span className="text-xs text-muted">{date(e.at, true)}</span>}
            </span>
          </li>
        ))}
      </ol>
      <p className="rounded-xl bg-blush-soft px-4 py-3 text-[13px] leading-relaxed text-ink-soft md:max-w-[340px]">{money}</p>
    </section>
  );
}

function Tracker({ order }: { order: OrderDetail }) {
  const current = steps.findIndex((s) => s.status === order.status);
  return (
    <ol className="grid grid-cols-4 rounded-2xl border border-line bg-white px-3 py-6 md:px-6">
      {steps.map((s, i) => {
        const done = i <= current;
        const at = order.reached[s.status];
        return (
          <li key={s.status} className="relative flex flex-col items-center gap-2.5 text-center">
            {/* Connector from the previous step, stopping short of both circles. */}
            {i > 0 && <span aria-hidden className={`absolute top-4 h-0.5 rounded-full ${i <= current ? "bg-berry" : "bg-line"}`} style={{ right: "calc(50% + 22px)", width: "calc(100% - 44px)" }} />}
            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                done ? "bg-berry text-white" : "border-2 border-line bg-white text-faint"
              } ${i === current ? "ring-[5px] ring-berry/15" : ""}`}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden /> : i + 1}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className={`text-[13px] ${done ? "font-medium text-ink" : "text-muted"}`}>{s.label}</span>
              <span className="hidden text-[11px] text-muted sm:block">{done && at ? date(at) : i === current + 1 ? s.text : ""}</span>
              {done && at && <span className="text-[11px] text-muted sm:hidden">{date(at).replace(/ \d{4}$/, "")}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function SumRow({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-ink-soft">
      <dt className="flex items-center gap-1.5">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}

/** Everything a shopper sees about one order: status, items, totals, delivery and payment. */
export function OrderDetailView({ order }: { order: OrderDetail }) {
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  const card = order.card?.brand && order.card.last4 ? `${order.card.brand[0].toUpperCase()}${order.card.brand.slice(1)} •••• ${order.card.last4}` : null;
  const again = order.items.filter((i) => i.available && i.inStock).map((i) => ({ slug: i.slug, quantity: i.quantity }));
  const cancelled = order.status === "cancelled";

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 md:flex-row md:items-center md:p-7">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${statusTone[order.status]}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
              {statusLabel[order.status]}
            </span>
            <span className="text-xs text-muted">Placed {date(order.createdAt, true)}</span>
          </div>
          <h2 className="text-[22px] font-medium tracking-[-0.01em] text-ink md:text-[28px]">Order {order.number}</h2>
          <p className="text-[13px] text-muted">
            {count} item{count === 1 ? "" : "s"} · <span className="font-medium text-ink">{formatPrice(order.total)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <BuyAgain items={again} />
          {order.card?.receiptUrl && (
            <a
              href={order.card.receiptUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-pill border border-line px-5 text-[13px] font-semibold text-ink transition-colors hover:border-ink"
            >
              <Receipt className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              Receipt
            </a>
          )}
        </div>
      </section>

      {cancelled ? <CancelledNote order={order} /> : <Tracker order={order} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-2xl border border-line bg-white px-5 pt-5 pb-2 md:px-6">
          <h2 className="flex items-center justify-between text-[13px] font-medium tracking-[0.04em] text-ink uppercase">
            Items
            <span className="text-xs font-normal tracking-normal text-muted normal-case">
              {count} item{count === 1 ? "" : "s"}
            </span>
          </h2>
          <ul className="mt-2 divide-y divide-line-soft text-[13px]">
            {order.items.map((i) => (
              <OrderItemRow key={i.slug} item={i} size="lg" />
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-5">
          <Box title="Summary" icon={Receipt}>
            <dl className="flex flex-col gap-2.5 text-[13px]">
              <SumRow label="Subtotal">{formatPrice(order.subtotal)}</SumRow>
              {order.discount > 0 && (
                <SumRow
                  label={
                    <>
                      Discount
                      {order.promoCode && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[11px] font-medium text-berry-deep">
                          <Tag className="h-3 w-3" strokeWidth={2} aria-hidden />
                          {order.promoCode}
                        </span>
                      )}
                    </>
                  }
                >
                  <span className="text-success">−{formatPrice(order.discount)}</span>
                </SumRow>
              )}
              <SumRow label="Delivery">{order.deliveryFee > 0 ? formatPrice(order.deliveryFee) : <span className="text-success">Free</span>}</SumRow>
            </dl>
            <div className="mt-4 flex items-baseline justify-between rounded-xl bg-blush-soft px-4 py-3">
              <span className="text-[13px] font-medium text-ink">{order.paymentStatus === "paid" ? "Total paid" : "Order total"}</span>
              <span className="text-[20px] font-medium text-ink tabular-nums">{formatPrice(order.total)}</span>
            </div>
          </Box>

          <Box title="Delivery" icon={MapPin}>
            <address className="flex flex-col gap-1 text-[13px] leading-relaxed text-ink-soft not-italic">
              <span className="font-medium text-ink">{order.shipping.name}</span>
              <span>
                {order.shipping.address}
                {order.shipping.unit && `, ${order.shipping.unit}`}
              </span>
              <span>{placeLine(order.shipping)}</span>
              <span className="mt-1.5 inline-flex items-center gap-1.5 text-muted">
                <Phone className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                {order.shipping.phone}
              </span>
            </address>
          </Box>

          <Box title="Payment" icon={CreditCard}>
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <span className="flex min-w-0 flex-col gap-0.5">
                <PaymentMethod name={order.paymentMethod} className="font-medium text-ink" />
                {card && <span className="text-xs text-muted">{card}</span>}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  order.paymentStatus === "paid" ? "bg-success-soft text-success" : order.paymentStatus === "refunded" ? "bg-tint-sky text-navy" : "bg-blush text-muted"
                }`}
              >
                {order.paymentStatus === "paid" ? "Paid" : order.paymentStatus === "refunded" ? "Refunded" : cancelled ? "Not charged" : "Awaiting payment"}
              </span>
            </div>
            {order.paymentStatus === "paid" && order.paidAt && <p className="mt-1.5 text-xs text-muted">Paid on {date(order.paidAt, true)}</p>}
          </Box>
        </div>
      </div>
    </div>
  );
}

