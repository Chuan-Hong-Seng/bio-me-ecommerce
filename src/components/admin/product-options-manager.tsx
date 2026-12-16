"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, BadgeCheck, Check, Eye, Leaf, Lightbulb, Package, Pencil, Plus, Trash2, X } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { addOption, deleteOption, moveOption, renameOption } from "@/app/admin/(portal)/product-option-actions";
import type { OptionKind, ProductOption } from "@/lib/product-options";
import { DietaryBadges, dietaryIcons } from "../dietary-badges";
import { Card, FormMessage, PageHeader, input } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import { Tooltip } from "./tooltip";

const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-blush-soft hover:text-ink disabled:pointer-events-none disabled:opacity-30";

type Group = { kind: OptionKind; title: string; one: string; text: string; placeholder: string; icon: React.ElementType; tint: string; tip: string };

const groups: Group[] = [
  {
    kind: "dietary",
    title: "Dietary badges",
    one: "badge",
    text: "Badges with an icon near the top of each product page.",
    placeholder: "e.g. Dairy free",
    icon: Leaf,
    tint: "bg-mint/70 text-berry-deep",
    tip: "Keep badges short, 1–2 words. Known badges get their own icon; new ones use the leaf.",
  },
  {
    kind: "certification",
    title: "Certifications",
    one: "certification",
    text: "Listed under “Quality and certifications” on product pages.",
    placeholder: "e.g. ISO 22000 certified",
    icon: BadgeCheck,
    tint: "bg-tint-sky text-navy",
    tip: "Only add certifications the product can prove. Shoppers may ask for the certificate.",
  },
  {
    kind: "format",
    title: "Formats",
    one: "format",
    text: "What the product is, shown under the product name. Each product has one.",
    placeholder: "e.g. Drink sachets",
    icon: Package,
    tint: "bg-tint-peach text-wine",
    tip: "Formats describe the product type, like Gummies or Powder. It shows as the first chip under the product name.",
  },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function AddForm({ group }: { group: Group }) {
  const [value, setValue] = useState("");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await addOption(prev, data);
    if (result.ok) setValue("");
    return result;
  }, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="kind" value={group.kind} />
      <div className="flex items-center gap-1.5 rounded-xl border border-line bg-white p-1.5 pl-3 transition-colors focus-within:border-berry focus-within:ring-4 focus-within:ring-berry/10">
        <Plus className="h-4 w-4 shrink-0 text-faint" strokeWidth={1.8} aria-hidden />
        <input
          name="label"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={40}
          placeholder={group.placeholder}
          aria-label={`New ${group.one}`}
          className="h-8 min-w-0 flex-1 bg-transparent text-[13px] text-ink placeholder:text-faint focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending || value.trim().length < 2}
          className="h-8 shrink-0 rounded-lg bg-berry-deep px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-ink disabled:bg-line disabled:text-muted"
        >
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {state.error && <FormMessage state={{ error: state.error }} />}
    </form>
  );
}

function OptionRow({ o, index, count }: { o: ProductOption; index: number; count: number }) {
  const [editing, setEditing] = useState(false);
  const [renameState, rename, renaming] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await renameOption(prev, data);
    if (result.ok) setEditing(false);
    return result;
  }, {});
  const [, move, moving] = useActionState<FormState, FormData>(moveOption, {});
  const [deleteState, remove, deleting] = useActionState<FormState, FormData>(deleteOption, {});
  const busy = moving || deleting || renaming;
  const error = (editing && renameState.error) || deleteState.error;
  const Icon = o.kind === "dietary" ? (dietaryIcons[o.label] ?? Leaf) : o.kind === "certification" ? Check : Package;

  return (
    <li className={`group flex flex-col gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-[#fafaf6] ${busy ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className="hidden w-4 shrink-0 text-right text-[11px] text-faint tabular-nums sm:inline">{index + 1}</span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-wine sm:h-9 sm:w-9">
          <Icon className="h-4 w-4" strokeWidth={o.kind === "certification" ? 2.4 : 1.8} aria-hidden />
        </span>

        {editing ? (
          <form action={rename} className="flex min-w-0 flex-1 items-center gap-1.5">
            <input type="hidden" name="id" value={o.id} />
            <input name="label" defaultValue={o.label} maxLength={40} required autoFocus aria-label="Name" className={`${input} h-9`} />
            <button type="submit" disabled={renaming} aria-label="Save" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-berry-deep text-white hover:bg-ink">
              <Check className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
            <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink">
              <X className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
          </form>
        ) : (
          <>
            <span className="line-clamp-2 min-w-0 flex-1 text-[14px] leading-snug font-medium text-ink sm:truncate">{o.label}</span>
            <span
              className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums sm:inline ${o.used ? "bg-success-soft text-success" : "bg-blush-soft text-muted"}`}
            >
              {o.used ? plural(o.used, "product") : "Unused"}
            </span>
            <span className="flex shrink-0 items-center opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <form action={move} className="contents">
                <input type="hidden" name="id" value={o.id} />
                <Tooltip label="Move up" side="top">
                  <button type="submit" name="dir" value="up" disabled={index === 0 || busy} aria-label={`Move ${o.label} up`} className={iconButton}>
                    <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                  </button>
                </Tooltip>
                <Tooltip label="Move down" side="top">
                  <button type="submit" name="dir" value="down" disabled={index === count - 1 || busy} aria-label={`Move ${o.label} down`} className={iconButton}>
                    <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                  </button>
                </Tooltip>
              </form>
              <Tooltip label="Rename" side="top">
                <button type="button" onClick={() => setEditing(true)} disabled={busy} aria-label={`Rename ${o.label}`} className={iconButton}>
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                </button>
              </Tooltip>
              <form id={`del-opt-${o.id}`} action={remove}>
                <input type="hidden" name="id" value={o.id} />
              </form>
              <ConfirmDialog
                title={`Delete “${o.label}”?`}
                message={
                  o.used
                    ? `It will also be taken off ${plural(o.used, "product")} that use it. This can't be undone.`
                    : "No products use it. It will no longer be offered on the product form."
                }
                confirmLabel="Delete"
                formId={`del-opt-${o.id}`}
                trigger={(open) => (
                  <Tooltip label="Delete" side="top">
                    <button type="button" onClick={open} disabled={busy} aria-label={`Delete ${o.label}`} className={`${iconButton} hover:bg-danger-soft hover:text-danger`}>
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                    </button>
                  </Tooltip>
                )}
              />
            </span>
          </>
        )}
      </div>
      {editing && o.used > 0 && !error && <p className="pl-[76px] text-[11px] text-muted">Renaming also updates the {plural(o.used, "product")} using it.</p>}
      {error && <FormMessage state={{ error }} />}
    </li>
  );
}

/** How the options look to shoppers, styled like the product page. */
function StorePreview({ kind, labels }: { kind: OptionKind; labels: string[] }) {
  if (labels.length === 0) return <p className="text-xs text-faint">Nothing to show yet.</p>;
  if (kind === "dietary") return <DietaryBadges items={labels} />;
  if (kind === "certification")
    return (
      <ul className="flex flex-wrap gap-2">
        {labels.map((c) => (
          <li key={c} className="inline-flex items-center gap-1.5 rounded-pill bg-blush-soft px-3 py-1.5 text-[13px] text-ink">
            <Check className="h-3.5 w-3.5 text-mint-deep" strokeWidth={2.5} aria-hidden />
            {c}
          </li>
        ))}
      </ul>
    );
  // A format shows as the first chip under the product name, next to size and flavour.
  return (
    <div className="flex flex-col gap-2.5">
      {labels.slice(0, 1).map((f) => (
        <ul key={f} className="flex flex-wrap gap-1.5 text-[13px] text-ink-soft">
          {[f, "60 gummies", "Strawberry flavour"].map((t, i) => (
            <li key={t} className={`rounded-pill border px-3 py-1 ${i === 0 ? "border-berry-deep/40 bg-white text-ink" : "border-line bg-white/60 text-faint"}`}>
              {t}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export function ProductOptionsManager({ options }: { options: ProductOption[] }) {
  const [kind, setKind] = useState<OptionKind>("dietary");
  const group = groups.find((g) => g.kind === kind)!;
  const list = options.filter((o) => o.kind === kind);
  const GroupIcon = group.icon;

  return (
    <>
      <PageHeader title="Product options" text="The badges, certifications and formats you can pick when adding a product." />

      <div role="tablist" aria-label="Option type" className="grid grid-cols-3 gap-2 sm:gap-3">
        {groups.map((g) => {
          const items = options.filter((o) => o.kind === g.kind);
          const inUse = items.filter((o) => o.used > 0).length;
          const selected = g.kind === kind;
          const Icon = g.icon;
          return (
            <button
              key={g.kind}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setKind(g.kind)}
              className={`flex flex-col items-start gap-0.5 rounded-2xl border bg-white p-3 text-left transition-all sm:flex-row sm:items-center sm:gap-3.5 sm:p-4 ${
                selected ? "border-berry-deep shadow-[0_0_0_3px_rgb(48_74_60/0.12)]" : "border-line/70 hover:border-line hover:shadow-[0_2px_8px_rgb(0_0_0/0.04)]"
              }`}
            >
              <span className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:flex ${g.tint}`}>
                <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] leading-tight font-medium text-ink sm:text-[13px]">{g.title}</span>
                <span className="hidden text-[11px] text-muted sm:block">{items.length ? `${inUse} of ${items.length} in use` : "None yet"}</span>
              </span>
              <span className={`-order-1 text-xl font-medium tracking-[-0.02em] tabular-nums sm:order-none sm:text-2xl ${selected ? "text-ink" : "text-faint"}`}>{items.length}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div role="tabpanel" aria-label={group.title} className="min-w-0">
        <Card className="flex flex-col gap-4 p-5 md:p-6">
          <div className="flex items-start gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${group.tint}`}>
              <GroupIcon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </span>
            <div>
              <h2 className="text-[15px] font-medium text-ink">{group.title}</h2>
              <p className="text-xs text-muted">{group.text} Shown on the product form in this order.</p>
            </div>
          </div>

          <AddForm key={kind} group={group} />

          {list.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line px-6 py-10 text-center">
              <GroupIcon className="h-6 w-6 text-faint" strokeWidth={1.5} aria-hidden />
              <p className="text-[13px] text-muted">No {group.one}s yet. Add the first one above.</p>
            </div>
          ) : (
            <ul className="-mx-3 flex flex-col">
              {list.map((o, i) => (
                <OptionRow key={o.id} o={o} index={i} count={list.length} />
              ))}
            </ul>
          )}
        </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card className="flex flex-col gap-3.5 p-5">
            <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <Eye className="h-4 w-4 text-muted" strokeWidth={1.8} aria-hidden />
              On the product page
            </div>
            <div className="rounded-xl bg-[#fafaf6] p-4">
              <StorePreview kind={kind} labels={list.map((o) => o.label)} />
            </div>
            <p className="text-[11px] text-muted">Each product shows only the ones ticked on its form.</p>
          </Card>
          <div className="flex gap-3 rounded-2xl border border-sun/60 bg-sun/15 p-4">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#8a5a00]" strokeWidth={1.8} aria-hidden />
            <p className="text-xs leading-relaxed text-ink-soft">{group.tip}</p>
          </div>
        </div>
      </div>
    </>
  );
}
