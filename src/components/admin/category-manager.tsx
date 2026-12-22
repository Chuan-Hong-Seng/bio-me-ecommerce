"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, FolderTree, Package, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteCategory, saveCategory, type FormState } from "@/app/admin/(portal)/catalog-actions";
import type { Category } from "@/lib/catalog-data";
import { Card, Field, FormMessage, PageHeader, buttonPrimary, buttonSecondary, input, row, rowNumber, table, tableWrap, tbody, tintFor, td, tdNo, th, thNo, thead } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import { Pagination } from "./pagination";
import { Tooltip } from "./tooltip";
import { ClearButton, FilterSelect, SearchBox, toolbarRow, type Filter } from "./table-toolbar";

const perPage = 10;
const usage: Filter = {
  name: "usage",
  label: "Products",
  options: [
    { value: "", label: "Any products" },
    { value: "with", label: "Has products" },
    { value: "empty", label: "Empty" },
  ],
};

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** "Add category" button that opens the form in a modal. */
function NewCategory({ nextOrder }: { nextOrder: number }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await saveCategory(prev, data);
    if (result.ok) {
      form.current?.reset();
      setName("");
      setSlug("");
      setSlugEdited(false);
      dialog.current?.close();
    }
    return result;
  }, {});

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={buttonPrimary}>
        <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        Add category
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="new-cat-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line/70 bg-white p-0 text-ink shadow-[0_24px_64px_rgb(28_28_26/0.18)] backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-6 py-5">
          <div>
            <h2 id="new-cat-title" className="text-[15px] font-medium text-ink">
              Add a category
            </h2>
            <p className="mt-0.5 text-xs text-muted">Shoppers browse the shop by these categories.</p>
          </div>
          <Tooltip label="Close" side="bottom">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="-mt-1 -mr-2 flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink"
            >
              <X className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
          </Tooltip>
        </div>
        <form ref={form} action={action} className="flex flex-col gap-4 px-6 py-5">
          <Field label="Name" htmlFor="cat-name">
            <input
              id="cat-name"
              name="name"
              required
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugEdited) setSlug(toSlug(e.target.value));
              }}
              placeholder="e.g. Heart health"
              className={input}
            />
          </Field>
          <Field label="URL name" htmlFor="cat-slug" hint={slug ? `biome.sg/shop?goal=${slug}` : "Filled in from the name"}>
            <input
              id="cat-slug"
              name="slug"
              maxLength={80}
              value={slug}
              onChange={(e) => {
                setSlug(toSlug(e.target.value));
                setSlugEdited(true);
              }}
              className={input}
            />
          </Field>
          <Field label="Short description" htmlFor="cat-desc" hint="Shown under the category name, e.g. “Hair, skin and nails”">
            <input id="cat-desc" name="description" maxLength={160} className={input} />
          </Field>
          <Field label="Display order" htmlFor="cat-order" hint="Lower numbers show first">
            <input id="cat-order" name="sortOrder" type="number" min={0} defaultValue={nextOrder} className={`${input} w-28`} />
          </Field>
          <FormMessage state={{ error: state.error }} />
          <div className="mt-1 flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className={buttonSecondary}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={buttonPrimary}>
              {pending ? "Adding…" : "Add category"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function CategoryRow({ category, maxProducts, n }: { category: Category; maxProducts: number; n: number }) {
  const [editing, setEditing] = useState(false);
  const [saveState, save, saving] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await saveCategory(prev, data);
    if (result.ok) setEditing(false);
    return result;
  }, {});
  const router = useRouter();
  const [deleteState, remove, deleting] = useActionState<FormState, FormData>(deleteCategory, {});
  const formId = `cat-${category.id}`;

  const message = deleteState.error || (editing && saveState.error);

  if (editing) {
    return (
      <>
        <tr className="bg-blush-soft/50">
          <td className={tdNo}>{n}</td>
          <td className={td}>
            <form id={formId} action={save} />
            <input type="hidden" name="id" value={category.id} form={formId} />
            <input name="name" form={formId} defaultValue={category.name} required maxLength={60} aria-label="Name" className={input} />
            <input name="description" form={formId} defaultValue={category.description} maxLength={160} aria-label="Short description" placeholder="Short description" className={`${input} mt-2`} />
          </td>
          <td className={td}>
            <input name="slug" form={formId} defaultValue={category.slug} maxLength={80} aria-label="URL name" className={input} />
          </td>
          <td className={td}>{category.products}</td>
          <td className={td}>
            <input name="sortOrder" form={formId} type="number" min={0} defaultValue={category.sortOrder} aria-label="Display order" className={`${input} max-w-[88px]`} />
          </td>
          <td className={`${td} text-right`}>
            <span className="inline-flex gap-1">
              <Tooltip label="Save changes" side="left">
                <button type="submit" form={formId} disabled={saving} aria-label="Save" className="flex h-8 w-8 items-center justify-center rounded-lg bg-berry-deep text-white hover:bg-ink">
                  <Check className="h-4 w-4" strokeWidth={2} aria-hidden />
                </button>
              </Tooltip>
              <Tooltip label="Cancel" side="left">
                <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink">
                  <X className="h-4 w-4" strokeWidth={2} aria-hidden />
                </button>
              </Tooltip>
            </span>
          </td>
        </tr>
        {message && (
          <tr>
            <td colSpan={6} className="px-4 pb-3">
              <FormMessage state={{ error: message }} />
            </td>
          </tr>
        )}
      </>
    );
  }

  const share = maxProducts ? Math.round((category.products / maxProducts) * 100) : 0;
  const initials = category.name
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

  return (
    <>
      <tr className={row}>
        <td className={tdNo}>{n}</td>
        <td className={td}>
          <span className="flex items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-semibold ${tintFor(category.slug)}`}>{initials}</span>
            <span className="min-w-0">
              <span className="block font-medium">{category.name}</span>
              <span className="block truncate text-xs text-muted">{category.description || "No description"}</span>
            </span>
          </span>
        </td>
        <td className={td}>
          <span className="inline-flex items-center rounded-md bg-[#f4f4ef] px-2 py-1 font-mono text-[11px]">
            <span className="text-faint">/shop?goal=</span>
            <span className="text-ink">{category.slug}</span>
          </span>
        </td>
        <td className={td}>
          {category.products === 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sun/40 px-2.5 py-1 text-[11px] font-medium text-ink">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#c98a12]" />
              Empty
            </span>
          ) : (
            <span className="flex items-center gap-3">
              <span className="w-6 text-right font-medium tabular-nums">{category.products}</span>
              <span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-blush-soft">
                <span className="block h-full rounded-full bg-[#7fbf9a]" style={{ width: `${share}%` }} />
              </span>
              <Link href={`/admin/products?category=${category.id}`} className="text-xs text-berry hover:text-ink hover:underline">
                View
              </Link>
            </span>
          )}
        </td>
        <td className={td}>
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-line px-1.5 text-[11px] font-medium text-ink-soft tabular-nums">{category.sortOrder}</span>
        </td>
        <td className={`${td} text-right`}>
          <span className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={`Edit ${category.name}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-blush-soft"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
              Edit
            </button>
            <form id={`delete-cat-${category.id}`} action={remove}>
              <input type="hidden" name="id" value={category.id} />
            </form>
            <ConfirmDialog
              {...(category.products
                ? {
                    tone: "neutral" as const,
                    title: `“${category.name}” still has products`,
                    message: `Move its ${category.products} product${category.products === 1 ? "" : "s"} to another category first, then delete it.`,
                    confirmLabel: "View its products",
                    onConfirm: () => router.push(`/admin/products?category=${category.id}`),
                  }
                : {
                    title: `Delete “${category.name}”?`,
                    message: "It will disappear from the shop menu. This can't be undone.",
                    confirmLabel: "Delete category",
                    formId: `delete-cat-${category.id}`,
                  })}
              trigger={(open) => (
                <Tooltip label={category.products ? "Move its products first" : "Delete category"} side="left">
                  <button
                    type="button"
                    onClick={open}
                    disabled={deleting}
                    aria-label={`Delete ${category.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                  </button>
                </Tooltip>
              )}
            />
          </span>
        </td>
      </tr>
      {deleteState.error && (
        <tr>
          <td colSpan={6} className="px-4 pb-3">
            <FormMessage state={deleteState} />
          </td>
        </tr>
      )}
    </>
  );
}

function Stat({ label, value, note, icon: Icon, warn = false }: { label: string; value: number; note: string; icon: React.ElementType; warn?: boolean }) {
  return (
    <Card className="flex items-center gap-4 p-4 md:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${warn ? "bg-sun/50 text-[#8a5a00]" : "bg-blush text-berry"}`}>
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

export function CategoryManager({ categories }: { categories: Category[] }) {
  const nextOrder = Math.max(0, ...categories.map((c) => c.sortOrder)) + 1;
  const [q, setQ] = useState("");
  const [use, setUse] = useState("");
  const [page, setPage] = useState(1);

  const needle = q.trim().toLowerCase();
  const matching = categories.filter(
    (c) => (!needle || [c.name, c.slug, c.description].some((v) => v.toLowerCase().includes(needle))) && (use === "" || (use === "with" ? c.products > 0 : c.products === 0)),
  );
  const pageCount = Math.max(1, Math.ceil(matching.length / perPage));
  const current = Math.min(page, pageCount);
  const shown = matching.slice((current - 1) * perPage, current * perPage);
  const assigned = categories.reduce((n, c) => n + c.products, 0);
  const maxProducts = Math.max(0, ...categories.map((c) => c.products));
  const empty = categories.filter((c) => c.products === 0).length;

  return (
    <>
      <PageHeader title="Categories" text="Group products so shoppers can browse by what they need.">
        <NewCategory nextOrder={nextOrder} />
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Categories" value={categories.length} note="Shown in the shop menu" icon={FolderTree} />
        <Stat label="Products sorted" value={assigned} note="Products that have a category" icon={Package} />
        <Stat label="Empty categories" value={empty} note={empty ? "Add products or remove them" : "Every category has products"} icon={empty ? AlertTriangle : CheckCircle2} warn={empty > 0} />
      </div>
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-4 md:px-6">
          <h2 className="flex items-center gap-2 text-[15px] font-medium text-ink">
            All categories
            <span className="rounded-full bg-blush-soft px-2 py-0.5 text-[11px] font-medium text-ink-soft tabular-nums">{categories.length}</span>
          </h2>
          <span className="text-xs text-muted">Lower order numbers show first in the shop</span>
        </div>
        {categories.length > 0 && (
          <div className={toolbarRow}>
            <SearchBox
              placeholder="Search name or URL name"
              aria-label="Search categories"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <FilterSelect
              filter={usage}
              value={use}
              onChange={(v) => {
                setUse(v);
                setPage(1);
              }}
            />
            {(q || use) && (
              <ClearButton
                onClick={() => {
                  setQ("");
                  setUse("");
                  setPage(1);
                }}
              />
            )}
          </div>
        )}
        {categories.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-muted">No categories yet. Add the first one.</p>
        ) : shown.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-muted">No categories match these filters.</p>
        ) : (
          <div className={tableWrap}>
            <table className={`${table} min-w-[760px]`}>
              <thead className={thead}>
                <tr>
                  <th className={thNo}>No.</th>
                  <th className={th}>Category</th>
                  <th className={th}>URL name</th>
                  <th className={th}>Products</th>
                  <th className={th}>Order</th>
                  <th className={`${th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className={tbody}>
                {shown.map((c, i) => (
                  <CategoryRow key={c.id} category={c} maxProducts={maxProducts} n={rowNumber(current, perPage, i)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={current} pageCount={pageCount} total={matching.length} perPage={perPage} onPage={setPage} />
      </Card>
    </>
  );
}
