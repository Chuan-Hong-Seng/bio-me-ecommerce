"use client";

import { useActionState, useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteCategory, saveCategory, type FormState } from "@/app/admin/(portal)/catalog-actions";
import type { Category } from "@/lib/catalog-data";
import { Card, Field, FormMessage, buttonPrimary, input, td, th } from "./admin-ui";
import { Pagination } from "./pagination";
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

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function NewCategory({ nextOrder }: { nextOrder: number }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await saveCategory(prev, data);
    if (result.ok) {
      form.current?.reset();
      setName("");
      setSlug("");
      setSlugEdited(false);
    }
    return result;
  }, {});

  return (
    <Card className="p-5 md:p-6 lg:sticky lg:top-24">
      <h2 className="text-[15px] font-medium text-ink">Add a category</h2>
      <p className="mt-0.5 mb-5 text-xs text-muted">Shoppers browse the shop by these categories.</p>
      <form ref={form} action={action} className="flex flex-col gap-4">
        <Field label="Name" htmlFor="cat-name">
          <input
            id="cat-name"
            name="name"
            required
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
        <FormMessage state={state} />
        <button type="submit" disabled={pending} className={buttonPrimary}>
          <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          {pending ? "Adding…" : "Add category"}
        </button>
      </form>
    </Card>
  );
}

function CategoryRow({ category }: { category: Category }) {
  const [editing, setEditing] = useState(false);
  const [saveState, save, saving] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await saveCategory(prev, data);
    if (result.ok) setEditing(false);
    return result;
  }, {});
  const [deleteState, remove, deleting] = useActionState<FormState, FormData>(deleteCategory, {});
  const formId = `cat-${category.id}`;

  const message = deleteState.error || (editing && saveState.error);

  if (editing) {
    return (
      <>
        <tr className="bg-blush-soft/50">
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
            <input name="sortOrder" form={formId} type="number" min={0} defaultValue={category.sortOrder} aria-label="Display order" className={`${input} w-20`} />
          </td>
          <td className={`${td} text-right`}>
            <span className="inline-flex gap-1">
              <button type="submit" form={formId} disabled={saving} aria-label="Save" title="Save" className="flex h-8 w-8 items-center justify-center rounded-lg bg-berry-deep text-white hover:bg-ink">
                <Check className="h-4 w-4" strokeWidth={2} aria-hidden />
              </button>
              <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" title="Cancel" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink">
                <X className="h-4 w-4" strokeWidth={2} aria-hidden />
              </button>
            </span>
          </td>
        </tr>
        {message && (
          <tr>
            <td colSpan={5} className="px-4 pb-3">
              <FormMessage state={{ error: message }} />
            </td>
          </tr>
        )}
      </>
    );
  }

  return (
    <>
      <tr>
        <td className={td}>
          <span className="block font-medium">{category.name}</span>
          {category.description && <span className="block text-xs text-muted">{category.description}</span>}
        </td>
        <td className={`${td} font-mono text-xs text-ink-soft`}>{category.slug}</td>
        <td className={td}>{category.products}</td>
        <td className={`${td} text-ink-soft`}>{category.sortOrder}</td>
        <td className={`${td} text-right`}>
          <span className="inline-flex gap-1">
            <button type="button" onClick={() => setEditing(true)} aria-label={`Edit ${category.name}`} title="Edit" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink">
              <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </button>
            <form
              action={remove}
              onSubmit={(e) => {
                if (!confirm(`Delete the “${category.name}” category?`)) e.preventDefault();
              }}
            >
              <input type="hidden" name="id" value={category.id} />
              <button type="submit" disabled={deleting} aria-label={`Delete ${category.name}`} title="Delete" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger">
                <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </button>
            </form>
          </span>
        </td>
      </tr>
      {deleteState.error && (
        <tr>
          <td colSpan={5} className="px-4 pb-3">
            <FormMessage state={deleteState} />
          </td>
        </tr>
      )}
    </>
  );
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  const nextOrder = Math.max(0, ...categories.map((c) => c.sortOrder)) + 1;
  const [q, setQ] = useState("");
  const [use, setUse] = useState("");
  const [page, setPage] = useState(1);

  const needle = q.trim().toLowerCase();
  const matching = categories.filter(
    (c) =>
      (!needle || [c.name, c.slug, c.description].some((v) => v.toLowerCase().includes(needle))) &&
      (use === "" || (use === "with" ? c.products > 0 : c.products === 0)),
  );
  const pageCount = Math.max(1, Math.ceil(matching.length / perPage));
  const current = Math.min(page, pageCount);
  const shown = matching.slice((current - 1) * perPage, current * perPage);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line-soft px-5 py-4 md:px-6">
          <h2 className="text-[15px] font-medium text-ink">All categories</h2>
          <span className="text-xs text-muted">{categories.length} total</span>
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
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px]">
              <thead className="bg-blush-soft/60">
                <tr>
                  <th className={th}>Category</th>
                  <th className={th}>URL name</th>
                  <th className={th}>Products</th>
                  <th className={th}>Order</th>
                  <th className={`${th} text-right`}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {shown.map((c) => (
                  <CategoryRow key={c.id} category={c} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={current} pageCount={pageCount} total={matching.length} perPage={perPage} onPage={setPage} />
      </Card>
      <NewCategory nextOrder={nextOrder} />
    </div>
  );
}
