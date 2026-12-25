import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout-form";
import { getSession } from "@/lib/auth";
import { onemapEnabled } from "@/lib/onemap";
import { splitPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

async function Checkout({ searchParams }: { searchParams: PageProps<"/checkout">["searchParams"] }) {
  const session = await getSession();
  const { cancelled } = await searchParams;
  const u = (session?.user ?? { name: "", email: "" }) as NonNullable<typeof session>["user"] & { phone?: string | null; address?: string | null; postalCode?: string | null; unit?: string | null; city?: string | null; country?: string | null };
  const phone = splitPhone(u.phone ?? "");
  return (
    <CheckoutForm
      autofill={onemapEnabled}
      guest={!session}
      cancelled={typeof cancelled === "string" ? cancelled.slice(0, 20) : undefined}
      defaults={{ name: u.name ?? "", email: u.email, phone: phone.local, phoneCountry: phone.country, address: u.address ?? "", unit: u.unit ?? "", city: u.city ?? "", postalCode: u.postalCode ?? "", country: u.country || phone.country }}
    />
  );
}

export default function CheckoutPage(props: PageProps<"/checkout">) {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 pt-8 pb-24 sm:px-6 md:pt-12">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <h1 className="font-serif text-[28px] font-medium tracking-[-0.01em] text-ink md:text-[44px]">Checkout</h1>
        {/* Payment itself happens on Stripe's page, so step 2 is shown but not clickable. */}
        <ol className="flex border-b border-line text-[15px]">
          <li aria-current="step" className="-mb-px border-b-2 border-ink px-5 pb-3 font-medium text-ink">
            1. Delivery
          </li>
          <li className="px-5 pb-3 text-muted">2. Payment</li>
        </ol>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-blush-soft" />}>
        <Checkout searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
