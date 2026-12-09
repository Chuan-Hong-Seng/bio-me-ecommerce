"use client";

import { startTransition, useActionState, useState } from "react";
import { CheckCircle2, ChevronDown, Printer, RotateCcw, Save, Undo2, XCircle } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { refundOrder, saveOrderNote, setPaymentStatus, updateOrderStatus } from "@/app/admin/(portal)/order-actions";
import type { OrderStatus } from "@/lib/account-data";
import type { PaymentStatus } from "@/lib/order-data";
import { forwardStep, nextStatuses } from "@/lib/order-status";
import { FormMessage, buttonPrimary, buttonSecondary, input, textarea } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";

const label: Record<OrderStatus, string> = {
  pending: "Move back to pending",
  confirmed: "Move back to confirmed",
  shipped: "Move back to shipped",
  delivered: "Mark as delivered",
  cancelled: "Cancel order",
};

/** Status buttons in the order header: the usual next step, cancel, and a menu for going back. */
export function OrderStatusActions({ number, status, unpaid, awaitingPayment = false }: { number: string; status: OrderStatus; unpaid: boolean; awaitingPayment?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateOrderStatus, {});
  const [reason, setReason] = useState("");
  // A Stripe order is confirmed automatically once paid; until then there's nothing to confirm.
  const forward = awaitingPayment ? undefined : forwardStep[status];
  const allowed = nextStatuses[status];
  const back = allowed.filter((s) => s !== forwardStep[status]?.to && s !== "cancelled");
  const formId = `status-${number}`;

  return (
    <div className="flex flex-col items-end gap-2">
      <form id={formId} action={action} className="flex flex-wrap items-center justify-end gap-2">
        <input type="hidden" name="number" value={number} />
        <input type="hidden" name="reason" value={reason} />
        <a href={`/admin/orders/${number}/invoice`} target="_blank" className={buttonSecondary}>
          <Printer className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          Invoice
        </a>
        {back.length > 0 && (
          <details className="group relative">
            <summary className={`${buttonSecondary} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              <Undo2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              More
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="absolute right-0 z-30 mt-1.5 w-56 rounded-xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgb(28_28_26/0.12)]">
              {back.map((s) => (
                <button key={s} type="submit" name="status" value={s} disabled={pending} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-ink hover:bg-blush-soft">
                  <RotateCcw className="h-3.5 w-3.5 text-muted" aria-hidden />
                  {label[s]}
                </button>
              ))}
            </div>
          </details>
        )}
        {allowed.includes("cancelled") && (
          <ConfirmDialog
            title={`Cancel order ${number}?`}
            message={
              <span className="flex flex-col gap-3">
                <span>The shopper&apos;s order will show as cancelled. {unpaid ? "" : "It was paid, so arrange a refund and mark the payment as refunded."}</span>
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Reason (optional), e.g. out of stock" aria-label="Reason for cancelling" className={input} />
              </span>
            }
            confirmLabel="Cancel order"
            cancelLabel="Keep order"
            onConfirm={() => {
              const f = document.getElementById(formId) as HTMLFormElement | null;
              const data = new FormData(f ?? undefined);
              data.set("status", "cancelled");
              data.set("reason", reason);
              startTransition(() => action(data));
            }}
            trigger={(open) => (
              <button type="button" onClick={open} disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-[13px] text-danger transition-colors hover:border-danger/40 hover:bg-danger-soft">
                <XCircle className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                Cancel order
              </button>
            )}
          />
        )}
        {awaitingPayment && (
          <span className="inline-flex h-10 items-center gap-2 rounded-lg bg-sun/40 px-4 text-[13px] text-ink">Waiting for the shopper to pay on Stripe</span>
        )}
        {forward && (
          <button type="submit" name="status" value={forward.to} disabled={pending} className={buttonPrimary}>
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            {pending ? "Saving…" : forward.label}
          </button>
        )}
      </form>
      {(state.error || state.ok) && (
        <div className="w-full max-w-md">
          <FormMessage state={state} />
        </div>
      )}
    </div>
  );
}

/** Mark the payment as received (with an optional bank or PayNow reference), not received, or refunded. */
export function PaymentControls({ number, status, reference }: { number: string; status: PaymentStatus; reference: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setPaymentStatus, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="number" value={number} />
      {status !== "paid" && (
        <input name="reference" defaultValue={reference} maxLength={120} placeholder="Transfer reference (optional)" aria-label="Transfer reference" className={input} />
      )}
      <div className="flex flex-wrap gap-2">
        {status !== "paid" && (
          <button type="submit" name="paymentStatus" value="paid" disabled={pending} className={`${buttonPrimary} flex-1`}>
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            Mark as paid
          </button>
        )}
        {status === "paid" && (
          <>
            <button type="submit" name="paymentStatus" value="unpaid" disabled={pending} className={`${buttonSecondary} flex-1`}>
              Not received
            </button>
            <button type="submit" name="paymentStatus" value="refunded" disabled={pending} className={`${buttonSecondary} flex-1`}>
              Refunded
            </button>
          </>
        )}
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** Private note for staff, e.g. "Leave with the guard". Shoppers never see it. */
export function OrderNote({ number, note }: { number: string; note: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOrderNote, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="number" value={number} />
      <textarea name="note" defaultValue={note} rows={3} maxLength={2000} placeholder="Only staff see this, e.g. “Called to confirm address”" aria-label="Staff note" className={textarea} />
      <div className="flex items-center justify-between gap-3">
        <FormMessage state={state} />
        <button type="submit" disabled={pending} className={`${buttonSecondary} ml-auto`}>
          <Save className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          {pending ? "Saving…" : "Save note"}
        </button>
      </div>
    </form>
  );
}

/** Full refund through Stripe for a paid order. */
export function StripeRefund({ number, total }: { number: string; total: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(refundOrder, {});
  const formId = `refund-${number}`;
  return (
    <div className="flex flex-col gap-3">
      <form id={formId} action={action}>
        <input type="hidden" name="number" value={number} />
      </form>
      <ConfirmDialog
        title={`Refund ${total} to the shopper?`}
        message="The full amount goes back to the card or account they paid with, usually within 5–10 business days. This can't be undone."
        confirmLabel="Refund in full"
        formId={formId}
        trigger={(open) => (
          <button type="button" onClick={open} disabled={pending} className={`${buttonSecondary} w-full text-danger hover:border-danger/40 hover:bg-danger-soft`}>
            <RotateCcw className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            {pending ? "Refunding…" : "Refund payment"}
          </button>
        )}
      />
      <FormMessage state={state} />
    </div>
  );
}
