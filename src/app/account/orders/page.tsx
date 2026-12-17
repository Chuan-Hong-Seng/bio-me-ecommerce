import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { PaymentMethod } from "@/components/stripe-mark";
import { OrderItemRow } from "@/components/account/order-item-row";
import { EmptyState } from "@/components/account/empty-state";
import { MobileSignOut } from "@/components/account/account-nav";
import { AccountSkeleton, RequireSession } from "@/components/account/require-session";
import { getOrders, type OrderStatus } from "@/lib/account-data";
import { formatPrice } from "@/lib/store-config";

export const metadata = { title: "Orders" };

const statusDot: Record<OrderStatus, string> = {
  pending: "bg-faint",
  confirmed: "bg-berry",
  shipped: "bg-berry",
  delivered: "bg-success",
  cancelled: "bg-danger",
};

const date = (d: string | Date) => new Date(d).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Singapore" });

async function OrderList({ userId }: { userId: string }) {
  const orders = await getOrders(userId);

  if (orders.length === 0) {
    return (
      <div>
        <EmptyState title="No orders yet" text="When you place an order, you can follow its status here." href="/shop" cta="Start shopping" />
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => (
        <li key={o.number} className="overflow-hidden rounded-xl border border-line bg-white">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-line bg-blush-soft px-5 py-4 text-[13px] sm:grid-cols-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted">Order</span>
              <span className="font-medium text-ink">{o.number}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted">Placed</span>
              <span className="text-ink">{date(o.createdAt)}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted">Status</span>
              <span className="inline-flex items-center gap-2 capitalize text-ink">
                <span className={`h-1.5 w-1.5 rounded-full ${statusDot[o.status]}`} aria-hidden />
                {o.status}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 sm:text-right">
              <span className="text-xs text-muted">Total</span>
              <span className="font-medium text-ink">{formatPrice(o.total)}</span>
            </div>
          </div>
          <ul className="divide-y divide-line-soft px-5 text-[13px]">
            {o.items.map((i) => (
              <OrderItemRow key={i.slug} item={i} />
            ))}
          </ul>
          <div className="flex items-center justify-between gap-3 border-t border-line-soft px-5 py-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              Paid by <PaymentMethod name={o.paymentMethod} className="font-medium text-ink-soft" />
            </span>
            <Link href={`/account/orders/${o.number}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:underline">
              View details
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function OrdersPage() {
  return (
    <div className="flex flex-col">
      <Suspense fallback={<AccountSkeleton />}>
        <RequireSession next="/account/orders">{({ user }) => <OrderList userId={user.id} />}</RequireSession>
      </Suspense>
      <MobileSignOut />
    </div>
  );
}
