"use client";

import { useActionState, useRef, useState } from "react";
import { Check, CircleCheck, Copy, Pause, Pencil, Play, Plus, Receipt, Share2, Tag, Trash2, Wallet, X } from "lucide-react";
import { deletePromo, savePromo, setPromoActive } from "@/app/admin/(portal)/promo-actions";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import type { Promo, PromoStatus } from "@/lib/promo-data";
import { codeValueLabel, formatDay } from "@/lib/promotions";
import { productionOrigin } from "@/lib/site-url";
import { Card, Field, FormMessage, PageHeader, buttonPrimary, buttonSecondary, input, money, row, rowNumber, table, tableWrap, tbody, td, tdNo, textarea, th, thNo, thead } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import { Pagination } from "./pagination";
import { ClearButton, FilterSelect, SearchBox, toolbarRow, type Filter } from "./table-toolbar";
import { Tooltip } from "./tooltip";

const perPage = 10;

const statusStyle: Record<PromoStatus, { label: string; cls: string; dot: string }> = {
  active: { label: "Active", cls: "bg-success-soft text-success", dot: "bg-success" },
  scheduled: { label: "Scheduled", cls: "bg-[#e5ecf7] text-[#2f4f8a]", dot: "bg-[#4a6fb5]" },
  paused: { label: "Paused", cls: "bg-blush text-ink-soft", dot: "bg-faint" },
  expired: { label: "Expired", cls: "bg-danger-soft text-danger", dot: "bg-danger" },
  "used-up": { label: "Used up", cls: "bg-sun/50 text-ink", dot: "bg-[#c98a12]" },
};

const statusFilter: Filter = {
  name: "status",
  label: "Status",
  options: [
    { value: "", label: "Any status" },
    ...Object.entries(statusStyle).map(([value, s]) => ({ value, label: s.label })),
  ],
};

function StatusBadge({ status }: { status: PromoStatus }) {
  const s = statusStyle[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${s.cls}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

function Stat({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: React.ElementType }) {
  return (
    <Card className="flex items-center gap-4 p-4 md:p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blush text-berry">
        <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block text-2xl leading-tight font-medium tracking-[-0.02em] text-ink tabular-nums">{value}</span>
        <span className="block truncate text-[11px] text-muted">{note}</span>
      </span>
    </Card>
  );
}

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Tooltip label={copied ? "Copied" : "Copy code"} side="top">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            // Clipboard blocked: nothing to do.
          }
        }}
        aria-label={`Copy ${code}`}
        className="flex h-6 w-6 items-center justify-center rounded-md text-faint transition-colors hover:bg-blush hover:text-ink"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-success" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      </button>
    </Tooltip>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard blocked: the text is still selectable.
        }
      }}
      className={`${buttonSecondary} shrink-0`}
    >
      {copied ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {copied ? "Copied" : label}
    </button>
  );
}

/** Link and ready-made caption for posting a code on Facebook. The link applies the code in the shopper's cart. */
function SharePanel({ promo }: { promo: Promo }) {
  const link = `${productionOrigin}/?promo=${promo.code}`;
  const caption = [
    `${codeValueLabel(promo)} at BioMe Wellness with code ${promo.code}${promo.minSpend ? ` on orders over S$${promo.minSpend}` : ""}.`,
    promo.expiresOn ? `Ends ${formatDay(promo.expiresOn)}.` : "",
    `Tap to shop, the code is added for you: ${link}`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-4 px-6 py-5">
      {promo.status !== "active" && (
        <p className="rounded-lg bg-sun/40 px-3.5 py-2.5 text-xs text-ink">
          This code is {statusStyle[promo.status].label.toLowerCase()}, so shoppers won&apos;t get the discount from this link yet.
        </p>
      )}
      <Field label="Share link" htmlFor="share-link" hint="Anyone who opens it gets the code in their cart.">
        <div className="flex gap-2">
          <input id="share-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} className={`${input} font-mono text-[12px]`} />
          <CopyButton text={link} label="Copy" />
        </div>
      </Field>
      <Field label="Post text" htmlFor="share-caption" hint="Paste into the Facebook post, or write your own.">
        <textarea id="share-caption" readOnly rows={3} value={caption} onFocus={(e) => e.currentTarget.select()} className={`${textarea} resize-none`} />
      </Field>
      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <CopyButton text={caption} label="Copy text" />
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1877f2] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0f63d6]">
          <Share2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          Share on Facebook
        </a>
      </div>
    </div>
  );
}

/** Add/edit form inside a modal. `promo` is null when adding. */
function PromoForm({ promo, onDone }: { promo: Promo | null; onDone: (result?: FormState) => void }) {
  const [type, setType] = useState<Promo["type"]>(promo?.type ?? "percent");
  const [code, setCode] = useState(promo?.code ?? "");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await savePromo(prev, data);
    if (result.ok) onDone(result);
    return result;
  }, {});

  return (
    <form action={action} className="flex flex-col gap-4 px-6 py-5">
      {promo && <input type="hidden" name="id" value={promo.id} />}
      <Field label="Code" htmlFor="promo-code" hint="3–20 letters and numbers. Shoppers type this in the cart.">
        <input
          id="promo-code"
          name="code"
          required
          autoFocus
          maxLength={20}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
          placeholder="e.g. NEWYEAR15"
          className={`${input} font-mono tracking-[0.06em] uppercase`}
        />
      </Field>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-soft">Discount</span>
        <div className="flex gap-2">
          <div role="radiogroup" aria-label="Discount type" className="grid shrink-0 grid-cols-2 gap-1 rounded-lg bg-blush-soft p-1">
            {(["percent", "amount"] as const).map((t) => (
              <label
                key={t}
                className={`flex h-8 cursor-pointer items-center justify-center rounded-md px-3 text-[13px] transition-colors ${type === t ? "bg-white font-medium text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-muted hover:text-ink"}`}
              >
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                {t === "percent" ? "Percent %" : "Amount S$"}
              </label>
            ))}
          </div>
          <span className="relative flex-1">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-muted">{type === "percent" ? "%" : "S$"}</span>
            <input
              name="value"
              type="number"
              required
              min={0.01}
              max={type === "percent" ? 100 : undefined}
              step="0.01"
              defaultValue={promo?.value}
              aria-label="Discount value"
              className={`${input} pl-9`}
            />
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Minimum spend (S$)" htmlFor="promo-min" hint="Leave blank for no minimum">
          <input id="promo-min" name="minSpend" type="number" min={0} step="0.01" defaultValue={promo?.minSpend ?? ""} className={input} />
        </Field>
        <Field label="Usage limit" htmlFor="promo-limit" hint="Total orders; blank for no limit">
          <input id="promo-limit" name="usageLimit" type="number" min={1} step={1} defaultValue={promo?.usageLimit ?? ""} className={input} />
        </Field>
        <Field label="Starts on" htmlFor="promo-start" hint="Blank to start now">
          <input id="promo-start" name="startsOn" type="date" defaultValue={promo?.startsOn ?? ""} className={input} />
        </Field>
        <Field label="Ends on" htmlFor="promo-end" hint="Last day it works; blank for no end">
          <input id="promo-end" name="expiresOn" type="date" defaultValue={promo?.expiresOn ?? ""} className={input} />
        </Field>
      </div>

      <Field label="Description" htmlFor="promo-desc" hint="Shown to shoppers in the cart. Filled in for you if left blank.">
        <input id="promo-desc" name="description" maxLength={120} defaultValue={promo?.description ?? ""} placeholder="e.g. 15% off for the New Year" className={input} />
      </Field>

      <label className="flex items-center justify-between gap-4 rounded-lg border border-line-soft px-3.5 py-3">
        <span>
          <span className="block text-[13px] font-medium text-ink">Active</span>
          <span className="block text-xs text-muted">Turn off to pause the code without deleting it</span>
        </span>
        <input type="checkbox" name="active" defaultChecked={promo?.active ?? true} className="peer sr-only" />
        <span className="relative h-6 w-11 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-berry peer-focus-visible:ring-4 peer-focus-visible:ring-berry/15 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
      </label>

      <FormMessage state={{ error: state.error }} />
      <div className="mt-1 flex justify-end gap-2">
        <button type="button" onClick={() => onDone()} className={buttonSecondary}>
          Cancel
        </button>
        <button type="submit" disabled={pending} className={buttonPrimary}>
          {pending ? "Saving…" : promo ? "Save changes" : `Add ${code || "code"}`}
        </button>
      </div>
    </form>
  );
}

function PromoRow({ promo, n, onEdit, onShare, onMessage }: { promo: Promo; n: number; onEdit: () => void; onShare: () => void; onMessage: (s: FormState) => void }) {
  const [, toggle, toggling] = useActionState<FormState, FormData>(async (prev, data) => {
    const r = await setPromoActive(prev, data);
    onMessage(r);
    return r;
  }, {});
  const [, remove, removing] = useActionState<FormState, FormData>(async (prev, data) => {
    const r = await deletePromo(prev, data);
    onMessage(r);
    return r;
  }, {});
  const share = promo.usageLimit ? Math.min(100, Math.round((promo.used / promo.usageLimit) * 100)) : 0;
  const iconButton = "flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors";

  return (
    <tr className={row}>
      <td className={tdNo}>{n}</td>
      <td className={td}>
        <span className="flex items-center gap-1.5">
          <span className="rounded-md border border-dashed border-berry/40 bg-blush-soft px-2 py-1 font-mono text-[12px] font-semibold tracking-[0.06em] text-berry-deep">{promo.code}</span>
          <CopyCode code={promo.code} />
          <button
            type="button"
            onClick={onShare}
            aria-label={`Share ${promo.code}`}
            className="inline-flex h-6 items-center gap-1 rounded-full bg-[#1877f2]/[0.08] px-2 text-[11px] font-medium text-[#1259b8] transition-colors hover:bg-[#1877f2] hover:text-white"
          >
            <Share2 className="h-3 w-3" strokeWidth={2} aria-hidden />
            Share
          </button>
        </span>
        <span className="mt-1 block max-w-[240px] truncate text-xs text-muted">{promo.description}</span>
      </td>
      <td className={td}>
        <span className="block font-medium">{codeValueLabel(promo)}</span>
        <span className="block text-xs text-muted">{promo.minSpend ? `Min. spend ${money(promo.minSpend)}` : "No minimum"}</span>
      </td>
      <td className={td}>
        <span className="block whitespace-nowrap">{promo.startsOn ? formatDay(promo.startsOn) : "Now"} → {promo.expiresOn ? formatDay(promo.expiresOn) : "No end"}</span>
      </td>
      <td className={td}>
        <span className="block font-medium tabular-nums">
          {promo.used}
          <span className="font-normal text-muted"> / {promo.usageLimit ?? "∞"}</span>
        </span>
        {promo.usageLimit !== null && (
          <span aria-hidden className="mt-1.5 block h-1.5 w-20 overflow-hidden rounded-full bg-blush-soft">
            <span className={`block h-full rounded-full ${share >= 100 ? "bg-[#c98a12]" : "bg-[#7fbf9a]"}`} style={{ width: `${share}%` }} />
          </span>
        )}
      </td>
      <td className={`${td} text-right font-medium tabular-nums`}>{promo.discountGiven ? money(promo.discountGiven) : <span className="font-normal text-faint">—</span>}</td>
      <td className={td}>
        <StatusBadge status={promo.status} />
      </td>
      <td className={`${td} text-right`}>
        <span className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${promo.code}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-blush-soft"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
            Edit
          </button>
          <form id={`toggle-${promo.id}`} action={toggle}>
            <input type="hidden" name="id" value={promo.id} />
            <input type="hidden" name="active" value={String(!promo.active)} />
            <Tooltip label={promo.active ? "Pause code" : "Resume code"} side="left">
              <button type="submit" disabled={toggling} aria-label={`${promo.active ? "Pause" : "Resume"} ${promo.code}`} className={`${iconButton} hover:border-ink hover:text-ink`}>
                {promo.active ? <Pause className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden /> : <Play className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />}
              </button>
            </Tooltip>
          </form>
          <form id={`delete-${promo.id}`} action={remove}>
            <input type="hidden" name="id" value={promo.id} />
          </form>
          <ConfirmDialog
            {...(promo.used
              ? {
                  tone: "neutral" as const,
                  title: `${promo.code} can't be deleted`,
                  message: (
                    <>
                      It was used on {promo.used} order{promo.used === 1 ? "" : "s"}, so it stays for the order history.{" "}
                      {promo.active ? "Pause it to stop shoppers using it." : "It's already paused, so shoppers can't use it."}
                    </>
                  ),
                  confirmLabel: promo.active ? "Pause instead" : "OK",
                  cancelLabel: promo.active ? "Cancel" : "Close",
                  formId: promo.active ? `toggle-${promo.id}` : undefined,
                }
              : {
                  title: `Delete ${promo.code}?`,
                  message: "Shoppers won't be able to use this code any more. This can't be undone.",
                  confirmLabel: "Delete code",
                  formId: `delete-${promo.id}`,
                })}
            trigger={(open) => (
              <Tooltip label="Delete code" side="left">
                <button type="button" onClick={open} disabled={removing} aria-label={`Delete ${promo.code}`} className={`${iconButton} hover:border-danger/40 hover:bg-danger-soft hover:text-danger`}>
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                </button>
              </Tooltip>
            )}
          />
        </span>
      </td>
    </tr>
  );
}

export function PromoManager({ promos }: { promos: Promo[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<{ promo: Promo | null; share?: boolean; key: number }>({ promo: null, key: 0 });
  const [message, setMessage] = useState<FormState>({});
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const open = (promo: Promo | null, share = false) => {
    setEditing((e) => ({ promo, share, key: e.key + 1 }));
    setMessage({});
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const needle = q.trim().toLowerCase();
  const matching = promos.filter((p) => (!needle || [p.code, p.description].some((v) => v.toLowerCase().includes(needle))) && (!status || p.status === status));
  const pageCount = Math.max(1, Math.ceil(matching.length / perPage));
  const current = Math.min(page, pageCount);
  const shown = matching.slice((current - 1) * perPage, current * perPage);

  const activeCount = promos.filter((p) => p.status === "active").length;
  const used = promos.reduce((n, p) => n + p.used, 0);
  const given = promos.reduce((n, p) => n + p.discountGiven, 0);

  return (
    <>
      <PageHeader title="Promotions" text="Promo codes shoppers can use in the cart.">
        <button type="button" onClick={() => open(null)} className={buttonPrimary}>
          <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          Add promo code
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Active codes" value={String(activeCount)} note={`${promos.length} codes in total`} icon={CircleCheck} />
        <Stat label="Times used" value={String(used)} note="Orders with a code, cancelled excluded" icon={Receipt} />
        <Stat label="Discount given" value={money(given)} note="Taken off those orders" icon={Wallet} />
      </div>

      {(message.ok || message.error) && <FormMessage state={message} />}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-4 md:px-6">
          <h2 className="flex items-center gap-2 text-[15px] font-medium text-ink">
            All promo codes
            <span className="rounded-full bg-blush-soft px-2 py-0.5 text-[11px] font-medium text-ink-soft tabular-nums">{promos.length}</span>
          </h2>
          <span className="text-xs text-muted">Codes with orders can be paused, not deleted</span>
        </div>
        {promos.length > 0 && (
          <div className={toolbarRow}>
            <SearchBox
              placeholder="Search code or description"
              aria-label="Search promo codes"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <FilterSelect
              filter={statusFilter}
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
            {(q || status) && (
              <ClearButton
                onClick={() => {
                  setQ("");
                  setStatus("");
                  setPage(1);
                }}
              />
            )}
          </div>
        )}
        {promos.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush text-berry">
              <Tag className="h-5 w-5" aria-hidden />
            </span>
            <p className="text-[13px] text-muted">No promo codes yet.</p>
            <button type="button" onClick={() => open(null)} className={buttonSecondary}>
              <Plus className="h-4 w-4" aria-hidden />
              Add the first code
            </button>
          </div>
        ) : shown.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-muted">No codes match these filters.</p>
        ) : (
          <div className={tableWrap}>
            <table className={`${table} min-w-[960px]`}>
              <thead className={thead}>
                <tr>
                  <th className={thNo}>No.</th>
                  <th className={th}>Code</th>
                  <th className={th}>Discount</th>
                  <th className={th}>Valid</th>
                  <th className={th}>Used</th>
                  <th className={`${th} text-right`}>Discount given</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className={tbody}>
                {shown.map((p, i) => (
                  <PromoRow key={p.id} promo={p} n={rowNumber(current, perPage, i)} onEdit={() => open(p)} onShare={() => open(p, true)} onMessage={setMessage} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={current} pageCount={pageCount} total={matching.length} perPage={perPage} onPage={setPage} />
      </Card>

      <dialog
        ref={dialog}
        aria-labelledby="promo-dialog-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-line/70 bg-white p-0 text-ink shadow-[0_24px_64px_rgb(28_28_26/0.18)] backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-6 py-5">
          <div>
            <h2 id="promo-dialog-title" className="text-[15px] font-medium text-ink">
              {editing.share && editing.promo ? `Share ${editing.promo.code} on Facebook` : editing.promo ? `Edit ${editing.promo.code}` : "Add a promo code"}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {editing.share && editing.promo
                ? `${codeValueLabel(editing.promo)} · used on ${editing.promo.used} order${editing.promo.used === 1 ? "" : "s"} so far.`
                : editing.promo
                  ? `Used on ${editing.promo.used} order${editing.promo.used === 1 ? "" : "s"} so far.`
                  : "Give shoppers a discount at checkout."}
            </p>
          </div>
          <Tooltip label="Close" side="bottom">
            <button type="button" onClick={close} aria-label="Close" className="-mt-1 -mr-2 flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink">
              <X className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
          </Tooltip>
        </div>
        {editing.share && editing.promo ? (
          <SharePanel key={editing.key} promo={editing.promo} />
        ) : (
          <PromoForm
            key={editing.key}
            promo={editing.promo}
            onDone={(result) => {
              if (result) setMessage(result);
              close();
            }}
          />
        )}
      </dialog>
    </>
  );
}
