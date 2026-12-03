import Link from "next/link";
import { Suspense } from "react";
import { Package } from "lucide-react";
import { AccountSkeleton, RequireSession } from "@/components/account/require-session";
import { getOrders, type OrderStatus } from "@/lib/account-data";
import { formatPrice } from "@/lib/store-config";

export const metadata = { title: "Orders" };

const statusStyle: Record<OrderStatus, string> = {
  pending: "bg-sun text-wine",
  confirmed: "bg-mint text-wine",
  shipped: "bg-blush text-berry",
  delivered: "bg-success-soft text-success",
  cancelled: "bg-danger-soft text-danger",
};

async function OrderList({ userId }: { userId: string }) {
  const orders = await getOrders(userId);

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-[20px] border border-line bg-white p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush text-berry">
          <Package className="h-5 w-5" strokeWidth={1.7} aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-serif text-xl font-medium text-ink">No orders yet</p>
          <p className="text-ink-soft">When you place an order, you can follow it here.</p>
        </div>
        <Link href="/shop" className="text-sm font-medium text-ink underline underline-offset-4 hover:text-berry">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => (
        <li key={o.number} className="rounded-[20px] border border-line bg-white p-5 md:p-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line pb-4">
            <span className="font-medium text-ink">Order {o.number}</span>
            <span className="text-sm text-muted">
              {new Date(o.createdAt).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Singapore" })}
            </span>
            <span className={`rounded-pill px-3 py-1 text-xs font-medium capitalize ${statusStyle[o.status]}`}>{o.status}</span>
            <span className="ml-auto font-medium text-ink">{formatPrice(o.total)}</span>
          </div>
          <ul className="flex flex-col gap-1.5 pt-4 text-sm text-ink-soft">
            {o.items.map((i) => (
              <li key={i.slug} className="flex justify-between gap-4">
                <span>
                  {i.quantity} × {i.name}
                </span>
                <span>{formatPrice(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Paid by {o.paymentMethod}</p>
        </li>
      ))}
    </ul>
  );
}

export default function OrdersPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-[30px] font-medium tracking-[-0.02em] text-ink md:text-[40px]">Orders</h1>
        <p className="text-ink-soft">Your order history and delivery status.</p>
      </div>
      <Suspense fallback={<AccountSkeleton />}>
        <RequireSession next="/account/orders">{({ user }) => <OrderList userId={user.id} />}</RequireSession>
      </Suspense>
    </div>
  );
}
