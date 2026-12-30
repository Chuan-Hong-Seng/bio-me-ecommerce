"use client";

import { startTransition, useActionState, useState } from "react";
import { Gift, Globe, Save, Truck } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { saveDelivery } from "@/app/admin/(portal)/delivery-actions";
import { deliveryFor, overseasCountries, type CountryRate, type DeliverySettings } from "@/lib/delivery-rules";
import { overseasQuote } from "@/lib/parcel";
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

type OverseasRow = { on: boolean; freeOver: string; eta: string };

const toRow = (r: CountryRate | undefined): OverseasRow =>
  r ? { on: true, freeOver: r.freeOver === null ? "" : String(r.freeOver), eta: r.eta } : { on: false, freeOver: "", eta: "" };

function Toggle({ name, checked, onChange, label }: { name: string; checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
      <input type="checkbox" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" aria-label={label} />
      <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-berry-deep peer-focus-visible:ring-4 peer-focus-visible:ring-berry/20" />
      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
    </label>
  );
}

function EtaInput({ name, value, onChange, label }: { name: string; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <input
      name={name}
      value={value}
      maxLength={60}
      onChange={(e) => onChange(e.target.value)}
      placeholder="e.g. 5–10 working days"
      aria-label={label}
      className="h-11 w-full max-w-[260px] rounded-lg border border-line bg-white px-3 text-[14px] text-ink outline-none placeholder:text-faint focus:border-berry focus:ring-4 focus:ring-berry/10"
    />
  );
}

/** One overseas country: off by default; when on, optional free-delivery amount and delivery time. The fee follows parcel weight. */
function OverseasCountry({ code, name, flag, row, onChange }: { code: string; name: string; flag: string; row: OverseasRow; onChange: (r: OverseasRow) => void }) {
  const set = (patch: Partial<OverseasRow>) => onChange({ ...row, ...patch });
  const light = overseasQuote(code, 500);
  const heavy = overseasQuote(code, 2500);
  return (
    <li className="flex flex-col gap-3 py-3.5">
      <div className="flex items-center gap-3">
        <span className="text-lg" aria-hidden>
          {flag}
        </span>
        <span className="flex-1 text-[14px] font-medium text-ink">{name}</span>
        <span className={`text-xs ${row.on ? "text-success" : "text-muted"}`}>{row.on ? "Delivering" : "Off"}</span>
        <Toggle name={`${code}_on`} checked={row.on} onChange={(on) => set({ on })} label={`Deliver to ${name}`} />
      </div>
      {row.on && (
        <div className="grid gap-3 pl-8 sm:grid-cols-3">
          <div className="flex flex-col gap-1 text-xs text-muted">
            Delivery fee
            <p className="flex h-11 items-center text-[14px] font-medium text-ink tabular-nums">
              {light ? `From ${money(light.fee)}` : "—"}
            </p>
            <span>By parcel weight. {heavy ? `${money(heavy.fee)} at 2.5 kg.` : ""}</span>
          </div>
          <label className="flex flex-col gap-1 text-xs text-muted">
            Free over (optional)
            <MoneyInput name={`${code}_freeOver`} value={row.freeOver} onChange={(freeOver) => set({ freeOver })} label={`Free delivery to ${name} from`} />
            {row.freeOver.trim() !== "" && <input type="hidden" name={`${code}_freeOn`} value="on" />}
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted">
            Delivery time
            <EtaInput name={`${code}_eta`} value={row.eta} onChange={(eta) => set({ eta })} label={`Delivery time to ${name}`} />
          </label>
        </div>
      )}
    </li>
  );
}

/** Admin → Delivery: Singapore's fee, free-delivery amount and time, then each overseas country we ship to. */
export function DeliveryForm({ initial }: { initial: DeliverySettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveDelivery, {});
  const [fee, setFee] = useState(String(initial.fee));
  const [freeOn, setFreeOn] = useState(initial.freeOver !== null);
  const [freeOver, setFreeOver] = useState(initial.freeOver === null ? "60" : String(initial.freeOver));
  const [eta, setEta] = useState(initial.eta);
  const [overseas, setOverseas] = useState<Record<string, OverseasRow>>(() => Object.fromEntries(overseasCountries.map((c) => [c.code, toRow(initial.overseas[c.code])])));

  const preview = { fee: Number(fee) || 0, freeOver: freeOn ? Number(freeOver) || null : null };
  const examples = [20, 45, 80].map((total) => ({ total, fee: deliveryFor(total, preview) }));
  const onCountries = overseasCountries.filter((c) => overseas[c.code].on);

  return (
    <form
      // Submit by hand: a form action resets the fields afterwards, which would flip the toggles back.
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
                <h2 className="text-[15px] font-medium text-ink">🇸🇬 Singapore delivery fee</h2>
                <p className="text-[13px] text-muted">Charged on every order in Singapore. Use 0 for free delivery on all orders.</p>
              </div>
              <MoneyInput name="fee" value={fee} onChange={setFee} label="Singapore delivery fee" />
              <label className="flex flex-col gap-1 text-xs text-muted">
                Delivery time (optional, shown on product pages and at checkout)
                <EtaInput name="eta" value={eta} onChange={setEta} label="Singapore delivery time" />
              </label>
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
                  <h2 className="text-[15px] font-medium text-ink">Free delivery in Singapore</h2>
                  <p className="text-[13px] text-muted">Orders at or above this amount (after promo codes) ship free. The cart shows a progress bar towards it.</p>
                </div>
                <Toggle name="freeOn" checked={freeOn} onChange={setFreeOn} label="Offer free delivery in Singapore" />
              </div>
              <MoneyInput name="freeOver" value={freeOver} onChange={setFreeOver} label="Free delivery from" disabled={!freeOn} />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-tint-sky text-berry-deep">
              <Globe className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <div>
                <h2 className="text-[15px] font-medium text-ink">Overseas delivery</h2>
                <p className="text-[13px] text-muted">
                  Turn on a country to offer it at checkout. Overseas postage follows SingPost weight bands. Countries that are off don&apos;t appear in the checkout list.
                </p>
              </div>
              <ul className="mt-2 divide-y divide-line-soft">
                {overseasCountries.map((c) => (
                  <OverseasCountry key={c.code} code={c.code} name={c.name} flag={c.flag} row={overseas[c.code]} onChange={(r) => setOverseas((o) => ({ ...o, [c.code]: r }))} />
                ))}
              </ul>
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

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-[13px] font-medium text-ink">What Singapore shoppers pay</h2>
          <p className="mt-0.5 text-xs text-muted">Preview with your current settings.</p>
          <ul className="mt-4 divide-y divide-line-soft">
            {examples.map((e) => (
              <li key={e.total} className="flex items-center justify-between py-2.5 text-[13px]">
                <span className="text-ink-soft">Order of {money(e.total)}</span>
                <span className={`font-medium tabular-nums ${e.fee === 0 ? "text-success" : "text-ink"}`}>{e.fee === 0 ? "Free delivery" : `+ ${money(e.fee)}`}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="text-[13px] font-medium text-ink">Delivering to</h2>
          <ul className="mt-3 flex flex-col gap-2 text-[13px]">
            <li className="flex justify-between gap-3">
              <span>🇸🇬 Singapore</span>
              <span className="tabular-nums text-ink-soft">{money(Number(fee) || 0)}</span>
            </li>
            {onCountries.map((c) => (
              <li key={c.code} className="flex justify-between gap-3">
                <span>
                  {c.flag} {c.name}
                </span>
                <span className="tabular-nums text-ink-soft">{overseasQuote(c.code, 500) ? `From ${money(overseasQuote(c.code, 500)!.fee)}` : "—"}</span>
              </li>
            ))}
          </ul>
          {onCountries.length === 0 && <p className="mt-3 text-xs text-muted">Singapore only. Turn on a country to deliver overseas.</p>}
        </div>
        <p className="rounded-lg bg-blush-soft px-3 py-2 text-xs text-ink-soft">
          Shown in the cart, checkout, product pages and footer. Orders already placed keep the fee they paid.
        </p>
      </aside>
    </form>
  );
}
