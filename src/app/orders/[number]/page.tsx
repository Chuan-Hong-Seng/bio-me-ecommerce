import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderDetailView } from "@/components/account/order-detail-view";
import { EmptyState } from "@/components/account/empty-state";
import { getGuestOrder } from "@/lib/account-data";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

/** Order tracking for guest checkouts; the link carries the order's secret token. */
async function GuestOrder({ params, searchParams }: PageProps<"/orders/[number]">) {
  const [{ number }, { t }] = await Promise.all([params, searchParams]);
  const order = typeof t === "string" ? await getGuestOrder(t, decodeURIComponent(number)) : null;
  if (!order) {
    return <EmptyState title="Order not found" text="This tracking link isn't valid. Check you copied the whole link from your order confirmation." href="/" cta="Back to the shop" />;
  }
  return (
    <>
      <OrderDetailView order={order} />
      <p className="text-center text-[13px] text-muted">
        Want all your orders in one place?{" "}
        <Link href="/sign-up" className="font-medium text-ink underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </>
  );
}

export default function GuestOrderPage(props: PageProps<"/orders/[number]">) {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 pt-8 pb-24 md:px-6 md:pt-14">
      <h1 className="text-[24px] font-medium tracking-[-0.02em] text-ink md:text-[34px]">Your order</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-blush-soft" />}>
        <GuestOrder {...props} />
      </Suspense>
    </main>
  );
}
