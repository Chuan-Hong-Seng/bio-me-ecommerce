"use client";

import { startTransition, useActionState, useState } from "react";
import { Gift, Save, Truck } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { saveDelivery } from "@/app/admin/(portal)/delivery-actions";
import { deliveryFor, type DeliverySettings } from "@/lib/delivery-rules";
import { FormMessage, buttonPrimary } from "./admin-ui";

const money = (v: number) => `S$${v.toFixed(2)}`;

function MoneyInput({ name, value, onChange, label, disabled }: { name: string; value: string; onChange: (v: string) => void; label: string; disabled?: boolean }) {
  return (
    <div className={`flex h-11 w-full max-w-[220px] items-center rounded-lg border border-line bg-white focus-within:border-berry focus-within:ring-4 focus-within:ring-berry/10 ${disabled ? "opacity-50" : ""}`}>
      <span className="pl-3 text-[13px] text-muted">S$</span>
      <input
        name={name}
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label={label}
        className="h-full w-full bg-transparent px-2 text-[14px] font-medium text-ink tabular-nums outline-none"
      />
    </div>
  );
}

/** Admin → Delivery: one flat fee, plus an optional free-delivery threshold. */
export function DeliveryForm({ initial }: { initial: DeliverySettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveDelivery, {});
  const [fee, setFee] = useState(String(initial.fee));
  const [freeOn, setFreeOn] = useState(initial.freeOver !== null);
  const [freeOver, setFreeOver] = useState(initial.freeOver === null ? "60" : String(initial.freeOver));

  const preview: DeliverySettings = { fee: Number(fee) || 0, freeOver: freeOn ? Number(freeOver) || null : null };
  const examples = [20, 45, 80].map((total) => ({ total, fee: deliveryFor(total, preview) }));

  return (
    <form
      // Submit by hand: a form action resets the fields afterwards, which would flip the toggle back.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-4">
        <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint text-berry-deep">
              <Truck className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="flex flex-1 flex-col gap-3">
              <div>
                <h2 className="text-[15px] font-medium text-ink">Delivery fee</h2>
                <p className="text-[13px] text-muted">Charged on every order in Singapore. Use 0 for free delivery on all orders.</p>
              </div>
              <MoneyInput name="fee" value={fee} onChange={setFee} label="Delivery fee" />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sun/60 text-gold-deep">
              <Gift className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="flex flex-1 flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-medium text-ink">Free delivery</h2>
                  <p className="text-[13px] text-muted">Orders at or above this amount (after promo codes) ship free.</p>
                </div>
                <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                  <input type="checkbox" name="freeOn" checked={freeOn} onChange={(e) => setFreeOn(e.target.checked)} className="peer sr-only" aria-label="Offer free delivery" />
                  <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-berry-deep peer-focus-visible:ring-4 peer-focus-visible:ring-berry/20" />
                  <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                </label>
              </div>
              <MoneyInput name="freeOver" value={freeOver} onChange={setFreeOver} label="Free delivery from" disabled={!freeOn} />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="mr-auto">
            <FormMessage state={state} />
          </div>
          <button type="submit" disabled={pending} className={buttonPrimary}>
            <Save className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      <aside className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-[13px] font-medium text-ink">What shoppers pay</h2>
        <p className="mt-0.5 text-xs text-muted">Preview with your current settings.</p>
        <ul className="mt-4 divide-y divide-line-soft">
          {examples.map((e) => (
            <li key={e.total} className="flex items-center justify-between py-2.5 text-[13px]">
              <span className="text-ink-soft">Order of {money(e.total)}</span>
              <span className={`font-medium tabular-nums ${e.fee === 0 ? "text-success" : "text-ink"}`}>{e.fee === 0 ? "Free delivery" : `+ ${money(e.fee)}`}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 rounded-lg bg-blush-soft px-3 py-2 text-xs text-ink-soft">
          Shown in the cart, checkout, product pages and footer. Orders already placed keep the fee they paid.
        </p>
      </aside>
    </form>
  );
}
