import Image from "next/image";
import { placeLine } from "@/lib/sg-address";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PaymentBadge, money, sgDate } from "@/components/admin/admin-ui";
import { PrintButton } from "@/components/admin/print-button";
import { requireAdmin } from "@/lib/admin-data";
import { getOrder } from "@/lib/order-data";

export const metadata = { title: "Invoice", robots: { index: false } };

async function Invoice({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  await requireAdmin(`/admin/orders/${number}/invoice`);
  const o = await getOrder(decodeURIComponent(number));
  if (!o) notFound();

  return (
    <article className="mx-auto w-full max-w-[760px] rounded-2xl border border-line/70 bg-white p-8 shadow-[0_1px_2px_rgb(28_28_26/0.04)] md:p-12 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line-soft pb-8">
        <div className="flex flex-col gap-2">
          <Image src="/images/brand/logo-dark.png" alt="BioMe wellness" width={1140} height={565} priority className="h-12 w-auto self-start" />
          <p className="text-xs text-muted">BioMe wellness · Singapore</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Invoice</p>
          <p className="mt-1 font-mono text-lg font-semibold text-ink">{o.number}</p>
          <p className="mt-1 text-xs text-muted">{sgDate(o.createdAt, true)}</p>
        </div>
      </header>

      <section className="grid gap-6 border-b border-line-soft py-8 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-[11px] font-medium tracking-[0.12em] text-muted uppercase">Bill and deliver to</p>
          <p className="text-[13px] font-medium text-ink">{[o.shipping.title, o.shipping.name || o.customer.name].filter(Boolean).join(" ")}</p>
          <p className="text-[13px] leading-relaxed text-ink-soft">
            {o.shipping.address}
            {o.shipping.unit && `, ${o.shipping.unit}`}
            {o.shipping.postalCode && (
              <>
                <br />
                {placeLine(o.shipping)}
              </>
            )}
            {o.shipping.phone && (
              <>
                <br />
                {o.shipping.phone}
              </>
            )}
            <br />
            {o.customer.email}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="mb-2 text-[11px] font-medium tracking-[0.12em] text-muted uppercase">Payment</p>
          <p className="text-[13px] text-ink">{o.paymentMethod}</p>
          <p className="mt-1.5">
            <PaymentBadge status={o.paymentStatus} />
          </p>
          {o.paymentReference && <p className="mt-1.5 font-mono text-xs text-muted">Ref {o.paymentReference}</p>}
        </div>
      </section>

      <table className="mt-8 w-full text-[13px]">
        <thead>
          <tr className="border-b border-line text-left text-[11px] tracking-[0.08em] text-muted uppercase">
            <th className="pb-3 font-medium">Item</th>
            <th className="pb-3 text-right font-medium">Qty</th>
            <th className="pb-3 text-right font-medium">Unit price</th>
            <th className="pb-3 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {o.items.map((i) => (
            <tr key={i.slug}>
              <td className="py-3 text-ink">{i.name}</td>
              <td className="py-3 text-right tabular-nums">{i.quantity}</td>
              <td className="py-3 text-right tabular-nums">{money(i.unitPrice)}</td>
              <td className="py-3 text-right font-medium tabular-nums">{money(i.quantity * i.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-6 ml-auto flex w-full max-w-[280px] flex-col gap-2 border-t border-line pt-4 text-[13px]">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal</dt>
          <dd className="tabular-nums">{money(o.subtotal)}</dd>
        </div>
        {o.discount > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted">{o.promoCode ? `Promo ${o.promoCode}` : "Discount"}</dt>
            <dd className="tabular-nums">−{money(o.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted">Delivery</dt>
          <dd className="tabular-nums">{o.deliveryFee ? money(o.deliveryFee) : "Free"}</dd>
        </div>
        <div className="mt-1 flex justify-between border-t border-line-soft pt-3 text-base font-semibold text-ink">
          <dt>Total (SGD)</dt>
          <dd className="tabular-nums">{money(o.total)}</dd>
        </div>
      </dl>

      <footer className="mt-12 border-t border-line-soft pt-6 text-center text-xs text-muted">Thank you for shopping with BioMe. Better Bio. Better Me.</footer>
    </article>
  );
}

export default function InvoicePage({ params }: PageProps<"/admin/orders/[number]/invoice">) {
  return (
    <main data-admin className="flex min-h-[100svh] flex-1 flex-col items-center gap-6 bg-[#f4f4ef] px-4 py-8 print:bg-white print:p-0">
      <div className="flex w-full max-w-[760px] justify-end print:hidden">
        <PrintButton />
      </div>
      <Suspense fallback={<div className="h-96 w-full max-w-[760px] animate-pulse rounded-2xl bg-white" />}>
        <Invoice params={params} />
      </Suspense>
    </main>
  );
}
