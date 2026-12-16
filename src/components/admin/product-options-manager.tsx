"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, BadgeCheck, Check, Leaf, Package, Pencil, Plus, Trash2, X } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { addOption, deleteOption, moveOption, renameOption } from "@/app/admin/(portal)/product-option-actions";
import type { OptionKind, ProductOption } from "@/lib/product-options";
import { dietaryIcons } from "../dietary-badges";
import { Card, FormMessage, PageHeader, buttonPrimary, input } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import { Tooltip } from "./tooltip";

const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-ink hover:text-ink disabled:pointer-events-none disabled:opacity-35";

const groups: { kind: OptionKind; title: string; text: string; placeholder: string; icon: React.ElementType; one: string }[] = [
  {
    kind: "dietary",
    title: "Dietary badges",
    text: "Shown as badges with an icon on product pages.",
    placeholder: "e.g. Dairy free",
    icon: Leaf,
    one: "badge",
  },
  {
    kind: "certification",
    title: "Certifications",
    text: "Listed under “Quality and certifications” on product pages.",
    placeholder: "e.g. ISO 22000 certified",
    icon: BadgeCheck,
    one: "certification",
  },
  {
    kind: "format",
    title: "Formats",
    text: "What the product is. One per product.",
    placeholder: "e.g. Drink sachets",
    icon: Package,
    one: "format",
  },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function AddForm({ kind, placeholder }: { kind: OptionKind; placeholder: string }) {
  const [value, setValue] = useState("");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await addOption(prev, data);
    if (result.ok) setValue("");
    return result;
  }, {});
  return (
    <form action={action} className="flex flex-col gap-2 border-b border-line-soft px-5 py-4">
      <input type="hidden" name="kind" value={kind} />
      <div className="flex gap-2">
        <input name="label" value={value} onChange={(e) => setValue(e.target.value)} maxLength={40} placeholder={placeholder} aria-label="New option" className={input} />
        <button type="submit" disabled={pending || value.trim().length < 2} className={`${buttonPrimary} shrink-0 px-3`}>
          <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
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
  const Icon = o.kind === "dietary" ? (dietaryIcons[o.label] ?? Leaf) : null;

  return (
    <li className={`flex flex-col gap-2 px-5 py-2.5 ${busy ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line text-[11px] font-medium text-ink-soft tabular-nums">{index + 1}</span>

        {editing ? (
          <form action={rename} className="flex min-w-0 flex-1 items-center gap-1.5">
            <input type="hidden" name="id" value={o.id} />
            <input name="label" defaultValue={o.label} maxLength={40} required autoFocus aria-label="Name" className={`${input} h-8`} />
            <button type="submit" disabled={renaming} aria-label="Save" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-berry-deep text-white hover:bg-ink">
              <Check className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
            <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink">
              <X className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
          </form>
        ) : (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-ink">
                {Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-wine" strokeWidth={1.8} aria-hidden />}
                <span className="truncate">{o.label}</span>
              </span>
              <span className={`text-[11px] ${o.used ? "text-muted" : "text-faint"}`}>{o.used ? `Used by ${plural(o.used, "product")}` : "Not used yet"}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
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
                    <button type="button" onClick={open} disabled={busy} aria-label={`Delete ${o.label}`} className={`${iconButton} hover:border-danger/40 hover:bg-danger-soft hover:text-danger`}>
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                    </button>
                  </Tooltip>
                )}
              />
            </span>
          </>
        )}
      </div>
      {editing && o.used > 0 && !error && <p className="pl-8 text-[11px] text-muted">Renaming also updates the {plural(o.used, "product")} using it.</p>}
      {error && <FormMessage state={{ error }} />}
    </li>
  );
}

function OptionCard({ group, options }: { group: (typeof groups)[number]; options: ProductOption[] }) {
  const Icon = group.icon;
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start gap-3 border-b border-line-soft px-5 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mint/60 text-berry-deep">
          <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[15px] font-medium text-ink">
            {group.title}
            <span className="rounded-full bg-blush-soft px-2 py-0.5 text-[11px] font-medium text-ink-soft tabular-nums">{options.length}</span>
          </h2>
          <p className="mt-0.5 text-xs text-muted">{group.text}</p>
        </div>
      </div>
      <AddForm kind={group.kind} placeholder={group.placeholder} />
      {options.length === 0 ? (
        <p className="px-5 py-10 text-center text-[13px] text-muted">No {group.one}s yet. Add one above.</p>
      ) : (
        <ul className="divide-y divide-line-soft">
          {options.map((o, i) => (
            <OptionRow key={o.id} o={o} index={i} count={options.length} />
          ))}
        </ul>
      )}
    </Card>
  );
}

export function ProductOptionsManager({ options }: { options: ProductOption[] }) {
  return (
    <>
      <PageHeader title="Product options" text="The choices offered when adding or editing a product. They appear on the form in this order." />
      <div className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {groups.map((g) => (
          <OptionCard key={g.kind} group={g} options={options.filter((o) => o.kind === g.kind)} />
        ))}
      </div>
    </>
  );
}
