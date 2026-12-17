import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { OrderDetailView } from "@/components/account/order-detail-view";
import { AccountSkeleton, RequireSession } from "@/components/account/require-session";
import { getOrder } from "@/lib/account-data";

export const metadata = { title: "Order details" };

async function Details({ userId, number }: { userId: string; number: string }) {
  const order = await getOrder(userId, number);
  if (!order) notFound();
  return <OrderDetailView order={order} />;
}

async function OrderFor({ params }: { params: Promise<{ number: string }> }) {
  const number = decodeURIComponent((await params).number);
  return <RequireSession next={`/account/orders/${number}`}>{({ user }) => <Details userId={user.id} number={number} />}</RequireSession>;
}

export default function OrderPage({ params }: PageProps<"/account/orders/[number]">) {
  return (
    <div className="flex flex-col gap-5">
      <Link href="/account/orders" className="inline-flex w-fit items-center gap-1 text-[13px] text-muted hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden />
        All orders
      </Link>
      <Suspense fallback={<AccountSkeleton />}>
        <OrderFor params={params} />
      </Suspense>
    </div>
  );
}
