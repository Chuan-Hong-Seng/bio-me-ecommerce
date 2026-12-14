"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, CloudUpload, GripVertical, ImagePlus, Plus, Star, Trash2, X } from "lucide-react";
import { saveProduct, type FormState } from "@/app/admin/(portal)/catalog-actions";
import type { CatalogProduct, Category, Highlight } from "@/lib/catalog-data";
import { Card, Field, FormMessage, buttonPrimary, buttonSecondary, input, textarea } from "./admin-ui";
import { Tooltip } from "./tooltip";

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const isImageUrl = (v: string) => /^\/[^/]/.test(v) || /^https:\/\/\S+$/.test(v);

function Panel({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 p-5 md:p-6">
      <div>
        <h2 className="text-[15px] font-medium text-ink">{title}</h2>
        {text && <p className="mt-0.5 text-xs text-muted">{text}</p>}
      </div>
      {children}
    </Card>
  );
}

const MAX_IMAGES = 8;

const tileButton = "flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_1px_4px_rgb(0_0_0/0.15)] hover:bg-white";

function Images({ initial, uploadsEnabled }: { initial: string[]; uploadsEnabled: boolean }) {
  const [images, setImages] = useState(initial);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const urlInput = useRef<HTMLInputElement>(null);

  const add = () => {
    const v = url.trim();
    if (!v) return;
    if (!isImageUrl(v)) return setError("Use a site path like /images/… or an https:// link.");
    if (images.includes(v)) return setError("That image is already added.");
    if (images.length >= MAX_IMAGES) return setError(`Up to ${MAX_IMAGES} images.`);
    setImages([...images, v]);
    setUrl("");
    setError("");
  };

  /** Moves the image at `from` so it sits at `to`. */
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= images.length) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setImages(next);
  };

  const endDrag = () => {
    setDragging(null);
    setOver(null);
  };

  return (
    <Panel title="Images" text="Drag to reorder. The first image is the main photo on the shop page.">
      <div aria-disabled={!uploadsEnabled} className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line bg-blush-soft/50 px-4 py-6 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-berry shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
          <CloudUpload className="h-5 w-5" strokeWidth={1.8} aria-hidden />
        </span>
        <p className="text-[13px] font-medium text-ink">{uploadsEnabled ? "Drop images here or click to upload" : "Image upload is coming soon"}</p>
        <p className="max-w-[360px] text-xs text-muted">
          {uploadsEnabled ? "JPG, PNG or WebP, up to 5 MB each." : "Uploads will work once the AWS S3 storage is connected. For now, add images by link below."}
        </p>
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <span>{images.length === 0 ? "No images yet" : `${images.length} of ${MAX_IMAGES} images`}</span>
        {images.length > 1 && (
          <span className="inline-flex items-center gap-1">
            <GripVertical className="h-3.5 w-3.5" aria-hidden />
            Drag to change the order
          </span>
        )}
      </div>

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {images.map((src, i) => (
          <li
            key={src}
            draggable
            onDragStart={(e) => {
              setDragging(i);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (over !== i) setOver(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragging !== null) move(dragging, i);
              endDrag();
            }}
            onDragEnd={endDrag}
            className={`group relative aspect-square cursor-grab overflow-hidden rounded-xl border bg-[#fafaf6] transition active:cursor-grabbing ${
              dragging === i ? "opacity-40" : ""
            } ${over === i && dragging !== null && dragging !== i ? "border-berry ring-2 ring-berry/25" : i === 0 ? "border-berry-deep/40" : "border-line"}`}
          >
            <input type="hidden" name="images" value={src} />
            {/* eslint-disable-next-line @next/next/no-img-element -- any admin-supplied URL, not only allowed hosts */}
            <img src={src} alt="" draggable={false} className="h-full w-full object-contain p-1.5" />

            <span
              className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums ${i === 0 ? "bg-berry-deep text-white" : "bg-white/95 text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]"}`}
            >
              {i === 0 ? "Main" : i + 1}
            </span>

            <span className="absolute top-2 right-2 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              {i > 0 && (
                <Tooltip label="Make main image" side="bottom">
                  <button type="button" onClick={() => move(i, 0)} aria-label="Make main image" className={tileButton}>
                    <Star className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                  </button>
                </Tooltip>
              )}
              <Tooltip label="Remove image" side="bottom">
                <button type="button" onClick={() => setImages(images.filter((x) => x !== src))} aria-label="Remove image" className={`${tileButton} text-danger`}>
                  <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                </button>
              </Tooltip>
            </span>

            {images.length > 1 && (
              <span className="absolute inset-x-2 bottom-2 flex justify-between opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                <Tooltip label="Move left" side="top">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move image left" className={`${tileButton} disabled:invisible`}>
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                  </button>
                </Tooltip>
                <Tooltip label="Move right" side="top">
                  <button
                    type="button"
                    onClick={() => move(i, i + 1)}
                    disabled={i === images.length - 1}
                    aria-label="Move image right"
                    className={`${tileButton} disabled:invisible`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                  </button>
                </Tooltip>
              </span>
            )}
          </li>
        ))}
        {images.length < MAX_IMAGES && (
          <li>
            <button
              type="button"
              onClick={() => urlInput.current?.focus()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-xs text-muted transition-colors hover:border-berry/50 hover:bg-blush-soft/50 hover:text-ink"
            >
              <ImagePlus className="h-5 w-5" strokeWidth={1.6} aria-hidden />
              Add image
            </button>
          </li>
        )}
      </ul>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="image-url" className="text-xs font-medium text-ink-soft">
          Add image by link
        </label>
        <div className="flex gap-2">
          <input
            ref={urlInput}
            id="image-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder="/images/scenes/marine-collagen.jpg or https://…"
            className={input}
          />
          <button type="button" onClick={add} className={`${buttonSecondary} shrink-0`}>
            <ImagePlus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            Add
          </button>
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    </Panel>
  );
}

function Highlights({ initial }: { initial: Highlight[] }) {
  const [rows, setRows] = useState(initial.length ? initial.map((h, i) => ({ ...h, key: i })) : [{ title: "", text: "", key: 0 }]);
  return (
    <Panel title="Highlights" text="Short selling points shown as cards on the product page. Up to 6.">
      <ul className="flex flex-col gap-3">
        {rows.map((r, i) => (
          <li key={r.key} className="flex items-start gap-2">
            <span className="mt-2.5 w-5 shrink-0 text-xs text-faint">{i + 1}</span>
            <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_1.4fr]">
              <input name="highlightTitle" defaultValue={r.title} maxLength={80} placeholder="Title, e.g. 10,000 mg collagen" aria-label={`Highlight ${i + 1} title`} className={input} />
              <input name="highlightText" defaultValue={r.text} maxLength={160} placeholder="One line of detail" aria-label={`Highlight ${i + 1} detail`} className={input} />
            </div>
            <Tooltip label="Remove highlight" side="top">
              <button
                type="button"
                onClick={() => setRows(rows.filter((x) => x.key !== r.key))}
                aria-label={`Remove highlight ${i + 1}`}
                className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </button>
            </Tooltip>
          </li>
        ))}
      </ul>
      {rows.length < 6 && (
        <button
          type="button"
          onClick={() =>
            setRows([
              ...rows,
              {
                title: "",
                text: "",
                key: Math.max(0, ...rows.map((x) => x.key)) + 1,
              },
            ])
          }
          className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-berry hover:text-ink"
        >
          <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          Add highlight
        </button>
      )}
    </Panel>
  );
}

function Checks({ name, options, selected }: { name: string; options: string[]; selected: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label key={o} className="cursor-pointer">
          <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="peer sr-only" />
          <span className="inline-flex h-8 items-center rounded-full border border-line bg-white px-3 text-xs text-ink-soft transition-colors peer-checked:border-berry peer-checked:bg-mint peer-checked:text-ink peer-focus-visible:ring-4 peer-focus-visible:ring-berry/15 hover:border-ink">
            {o}
          </span>
        </label>
      ))}
    </div>
  );
}

export function ProductForm({
  product,
  categories,
  options,
  uploadsEnabled,
}: {
  product?: CatalogProduct;
  categories: Category[];
  options: { dietary: string[]; certifications: string[]; formats: string[] };
  uploadsEnabled: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(product));
  const [status, setStatus] = useState(product?.status ?? "draft");

  return (
    <form action={action} className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="flex min-w-0 flex-col gap-4">
        <Panel title="Basic details">
          <Field label="Product name" htmlFor="p-name">
            <input
              id="p-name"
              name="name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugEdited) setSlug(toSlug(e.target.value));
              }}
              placeholder="e.g. Marine Collagen Powder"
              className={input}
            />
          </Field>
          <Field label="URL name" htmlFor="p-slug" hint={slug ? `biome.sg/products/${slug}` : "Filled in from the name"}>
            <input
              id="p-slug"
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
          <Field label="Tagline" htmlFor="p-tagline" hint="One short line under the name">
            <input id="p-tagline" name="tagline" maxLength={120} defaultValue={product?.tagline} placeholder="e.g. Beauty from within, every day." className={input} />
          </Field>
          <Field label="Description" htmlFor="p-desc">
            <textarea id="p-desc" name="description" rows={4} maxLength={1000} defaultValue={product?.description} placeholder="What it is and who it’s for." className={textarea} />
          </Field>
        </Panel>

        <Images initial={product?.images ?? []} uploadsEnabled={uploadsEnabled} />

        <Panel title="Product information" text="Printed on the label and shown on the product page.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Format" htmlFor="p-format">
              <select id="p-format" name="format" defaultValue={product?.format ?? ""} className={input}>
                <option value="">Choose…</option>
                {options.formats.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </Field>
            <Field label="Size" htmlFor="p-size">
              <input id="p-size" name="size" maxLength={80} defaultValue={product?.size} placeholder="e.g. 60 gummies" className={input} />
            </Field>
            <Field label="Flavour" htmlFor="p-flavour">
              <input id="p-flavour" name="flavour" maxLength={60} defaultValue={product?.flavour} placeholder="e.g. Strawberry" className={input} />
            </Field>
          </div>
          <Field label="Delivery time" htmlFor="p-delivery-time" hint="Optional. Shown on the product page.">
            <input id="p-delivery-time" name="deliveryTime" maxLength={120} defaultValue={product?.deliveryTime} placeholder="e.g. 2–4 business days" className={input} />
          </Field>
          <Field label="How to use" htmlFor="p-how">
            <textarea id="p-how" name="howToUse" rows={2} maxLength={600} defaultValue={product?.howToUse} placeholder="e.g. Take 2 gummies daily." className={textarea} />
          </Field>
          <Field label="Allergens" htmlFor="p-contains" hint="Leave blank if none">
            <input id="p-contains" name="contains" maxLength={120} defaultValue={product?.contains} placeholder="e.g. Fish" className={input} />
          </Field>
          <Field label="Dietary badges">
            <Checks name="dietary" options={options.dietary} selected={product?.dietary ?? []} />
          </Field>
          <Field label="Certifications">
            <Checks name="certifications" options={options.certifications} selected={product?.certifications ?? []} />
          </Field>
        </Panel>

        <Highlights initial={product?.highlights ?? []} />
      </div>

      <div className="flex flex-col gap-4 lg:sticky lg:top-24">
        <Panel title="Status">
          <div role="radiogroup" aria-label="Status" className="grid grid-cols-2 gap-1 rounded-lg bg-blush-soft p-1">
            {(["draft", "active"] as const).map((s) => (
              <label key={s} className="cursor-pointer">
                <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} className="peer sr-only" />
                <span className="flex h-8 items-center justify-center rounded-md text-[13px] text-ink-soft transition-colors peer-checked:bg-white peer-checked:font-medium peer-checked:text-ink peer-checked:shadow-[0_1px_2px_rgb(0_0_0/0.08)] peer-focus-visible:ring-2 peer-focus-visible:ring-berry/30">
                  {s === "draft" ? "Draft" : "Active"}
                </span>
              </label>
            ))}
          </div>
          <p className="-mt-1 text-xs text-muted">{status === "draft" ? "Hidden from shoppers while you finish it." : "Visible in the shop."}</p>
        </Panel>

        <Panel title="Organise">
          <Field label="Category" htmlFor="p-cat">
            <select id="p-cat" name="categoryId" required defaultValue={product?.categoryId ?? ""} className={input}>
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Link href="/admin/categories" className="-mt-2 text-xs text-berry hover:text-ink">
            Manage categories →
          </Link>
        </Panel>

        <Panel title="Price and stock">
          <Field label="Price (SGD)" htmlFor="p-price" hint="Leave blank to show “Price coming soon”">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-muted">S$</span>
              <input id="p-price" name="price" type="number" inputMode="decimal" min={0} step="0.01" defaultValue={product?.price ?? ""} placeholder="0.00" className={`${input} pl-9`} />
            </div>
          </Field>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-[13px] text-ink">In stock</span>
            <input type="checkbox" name="inStock" defaultChecked={product?.inStock ?? true} className="peer sr-only" />
            <span className="relative h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-berry peer-focus-visible:ring-4 peer-focus-visible:ring-berry/15 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
          </label>
        </Panel>

        <FormMessage state={state} />
        <div className="flex gap-2">
          <Link href={product ? `/admin/products/${product.id}` : "/admin/products"} className={`${buttonSecondary} flex-1`}>
            Cancel
          </Link>
          <button type="submit" disabled={pending} className={`${buttonPrimary} flex-[2]`}>
            {pending ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </div>
    </form>
  );
}
