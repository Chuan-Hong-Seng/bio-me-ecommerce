import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout-form";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

async function Checkout({ searchParams }: { searchParams: PageProps<"/checkout">["searchParams"] }) {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/checkout");
  const { cancelled } = await searchParams;
  const u = session.user as typeof session.user & { phone?: string | null; address?: string | null; postalCode?: string | null };
  return (
    <CheckoutForm
      cancelled={typeof cancelled === "string" ? cancelled.slice(0, 20) : undefined}
      defaults={{ name: u.name ?? "", phone: u.phone ?? "", address: u.address ?? "", postalCode: u.postalCode ?? "" }}
    />
  );
}

export default function CheckoutPage(props: PageProps<"/checkout">) {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 pt-8 pb-24 sm:px-6 md:pt-12">
      <h1 className="font-serif text-[28px] font-medium tracking-[-0.01em] text-ink md:text-[44px]">Checkout</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-blush-soft" />}>
        <Checkout searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
