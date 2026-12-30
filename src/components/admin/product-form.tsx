"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Check,
  Eye,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CloudUpload,
  FileText,
  FolderTree,
  ImageIcon,
  ImagePlus,
  Link2,
  Plus,
  Sparkles,
  Star,
  Tag,
  ToggleRight,
  Trash2,
  X,
} from "lucide-react";
import { saveProduct, type FormState } from "@/app/admin/(portal)/catalog-actions";
import { requestImageUpload } from "@/app/admin/(portal)/upload-actions";
import type { CatalogProduct, Category, Highlight } from "@/lib/catalog-data";
import type { Certificate } from "@/lib/certificates";
import { Card, Field, FormMessage, buttonPrimary, buttonSecondary, input, textarea } from "./admin-ui";
import { ProductCertificatesField } from "./product-certificates-field";
import { Tooltip } from "./tooltip";

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const isImageUrl = (v: string) => /^\/[^/]/.test(v) || /^https:\/\/\S+$/.test(v);

type PanelProps = { title: string; text?: string; icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>; aside?: React.ReactNode; children: React.ReactNode };

function PanelHead({ title, text, icon: Icon, aside }: Omit<PanelProps, "children">) {
  return (
    <div className="flex items-start gap-3">
      {Icon && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-mint/60 text-berry-deep">
          <Icon className="h-4 w-4" strokeWidth={1.8} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] leading-8 font-medium text-ink">{title}</h2>
        {text && <p className="-mt-1 text-xs text-muted">{text}</p>}
      </div>
      {aside}
    </div>
  );
}

function Panel({ children, ...head }: PanelProps) {
  return (
    <Card className="flex flex-col gap-4 p-5 md:p-6">
      <PanelHead {...head} />
      {children}
    </Card>
  );
}

const MAX_IMAGES = 8;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"];

const tileButton = "flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_1px_4px_rgb(0_0_0/0.15)] hover:bg-white";

type Upload = { id: string; name: string; preview: string; progress: number };

/** PUTs a file to a presigned URL, reporting progress from 0 to 1. */
function putFile(url: string, file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("upload failed")));
    xhr.onerror = () => reject(new Error("upload failed"));
    xhr.send(file);
  });
}

const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes("Files");

function Images({ images, setImages, uploadsEnabled }: { images: string[]; setImages: React.Dispatch<React.SetStateAction<string[]>>; uploadsEnabled: boolean }) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [url, setUrl] = useState("");
  const [showLink, setShowLink] = useState(!uploadsEnabled);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);

  const total = images.length + uploads.length;
  const full = total >= MAX_IMAGES;
  const pick = () => fileInput.current?.click();

  useEffect(() => {
    if (showLink && uploadsEnabled) urlInput.current?.focus();
  }, [showLink, uploadsEnabled]);

  /** Uploads files in parallel straight to S3; each shows a preview tile with progress until done. */
  const upload = (files: File[]) => {
    if (!uploadsEnabled || files.length === 0) return;
    const problems: string[] = [];
    const room = MAX_IMAGES - total;
    const valid = files.filter((f) => {
      if (!UPLOAD_TYPES.includes(f.type)) problems.push(`${f.name}: use a JPG, PNG or WebP image.`);
      else if (f.size > MAX_UPLOAD_BYTES) problems.push(`${f.name} is over 5 MB.`);
      else return true;
      return false;
    });
    if (valid.length > room) problems.push(room === 0 ? `You already have ${MAX_IMAGES} images.` : `Only ${room} more image${room === 1 ? "" : "s"} can be added.`);
    setErrors(problems);

    // Upload in parallel, but add finished images in the order they were picked.
    let queue = Promise.resolve();
    for (const file of valid.slice(0, room)) {
      const item: Upload = { id: crypto.randomUUID(), name: file.name, preview: URL.createObjectURL(file), progress: 0 };
      setUploads((u) => [...u, item]);
      const patch = (progress: number) => setUploads((u) => u.map((x) => (x.id === item.id ? { ...x, progress } : x)));
      const result = (async () => {
        const ticket = await requestImageUpload(file.type, file.size);
        if ("error" in ticket) throw new Error(ticket.error);
        await putFile(ticket.uploadUrl, file, patch);
        return ticket.publicUrl;
      })();
      result.catch(() => {}); // handled in the queue below; stops an early "unhandled rejection"
      queue = queue.then(async () => {
        try {
          const publicUrl = await result;
          setImages((prev) => (prev.length < MAX_IMAGES ? [...prev, publicUrl] : prev));
        } catch (e) {
          const msg = e instanceof Error && e.message !== "upload failed" ? e.message : `${file.name} didn't upload. Check your connection and try again.`;
          setErrors((list) => [...list, msg]);
        } finally {
          setUploads((u) => u.filter((x) => x.id !== item.id));
          URL.revokeObjectURL(item.preview);
        }
      });
    }
  };

  const addLink = () => {
    const v = url.trim();
    if (!v) return;
    if (!isImageUrl(v)) return setErrors(["Use a site path like /images/… or an https:// link."]);
    if (images.includes(v)) return setErrors(["That image is already added."]);
    if (full) return setErrors([`Up to ${MAX_IMAGES} images.`]);
    setImages([...images, v]);
    setUrl("");
    setErrors([]);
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

  const empty = total === 0;

  return (
    <div
        className="relative"
        onDragEnter={(e) => uploadsEnabled && hasFiles(e) && setDropActive(true)}
        onDragOver={(e) => {
          if (!uploadsEnabled || !hasFiles(e)) return;
          e.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropActive(false);
        }}
        onDrop={(e) => {
          if (!uploadsEnabled || !hasFiles(e)) return;
          e.preventDefault();
          setDropActive(false);
          upload(Array.from(e.dataTransfer.files));
        }}
      >
      <Card className="flex flex-col gap-4 p-5 md:p-6">
        <PanelHead
          icon={ImageIcon}
          title="Images"
          text={empty ? "Add up to 8 photos. The first one is the main photo in the shop." : "Drag to reorder. The first image is the main photo in the shop."}
          aside={
            !empty && (
              <span className="mt-1.5 shrink-0 rounded-full bg-blush-soft px-2.5 py-1 text-[11px] font-medium text-ink-soft tabular-nums">
                {total} / {MAX_IMAGES}
              </span>
            )
          }
        />

        <input
          ref={fileInput}
          type="file"
          accept={UPLOAD_TYPES.join(",")}
          multiple
          hidden
          onChange={(e) => {
            upload(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />

        {empty ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-[linear-gradient(180deg,var(--color-blush-soft),transparent)] px-6 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-berry shadow-[0_2px_8px_rgb(0_0_0/0.06)]">
              <CloudUpload className="h-6 w-6" strokeWidth={1.7} aria-hidden />
            </span>
            {uploadsEnabled ? (
              <>
                <div>
                  <p className="text-[15px] font-medium text-ink">Drag photos here</p>
                  <p className="mt-1 text-xs text-muted">JPG, PNG or WebP · up to 5 MB each · square photos look best</p>
                </div>
                <button type="button" onClick={pick} className={`${buttonPrimary} mt-1 rounded-full px-5`}>
                  <ImagePlus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  Choose photos
                </button>
              </>
            ) : (
              <div>
                <p className="text-[15px] font-medium text-ink">Image upload is coming soon</p>
                <p className="mt-1 max-w-[360px] text-xs text-muted">Uploads will work once AWS S3 storage is connected. For now, add images by link below.</p>
              </div>
            )}
          </div>
        ) : (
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
                  if (hasFiles(e)) return;
                  e.preventDefault();
                  if (over !== i) setOver(i);
                }}
                onDrop={(e) => {
                  if (hasFiles(e)) return;
                  e.preventDefault();
                  if (dragging !== null) move(dragging, i);
                  endDrag();
                }}
                onDragEnd={endDrag}
                className={`group relative aspect-square cursor-grab overflow-hidden rounded-xl border bg-[#fafaf6] transition active:cursor-grabbing ${
                  i === 0 ? "col-span-2 row-span-2" : ""
                } ${dragging === i ? "opacity-40" : ""} ${
                  over === i && dragging !== null && dragging !== i ? "border-berry ring-2 ring-berry/25" : i === 0 ? "border-berry-deep/30" : "border-line"
                }`}
              >
                <input type="hidden" name="images" value={src} />
                {/* eslint-disable-next-line @next/next/no-img-element -- any admin-supplied URL, not only allowed hosts */}
                <img src={src} alt="" draggable={false} className={`h-full w-full object-contain ${i === 0 ? "p-3" : "p-1.5"}`} />

                <span
                  className={`absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums ${
                    i === 0 ? "bg-berry-deep text-white" : "bg-white/95 text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
                  }`}
                >
                  {i === 0 && <Star className="h-2.5 w-2.5 fill-current" aria-hidden />}
                  {i === 0 ? "Main photo" : i + 1}
                </span>

                <span className="absolute top-2 right-2 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  {i > 0 && (
                    <Tooltip label="Make main photo" side="bottom">
                      <button type="button" onClick={() => move(i, 0)} aria-label="Make main photo" className={tileButton}>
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

            {uploads.map((u, j) => (
              <li
                key={u.id}
                aria-label={`Uploading ${u.name}`}
                className={`relative aspect-square overflow-hidden rounded-xl border border-line bg-[#fafaf6] ${images.length === 0 && j === 0 ? "col-span-2 row-span-2" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file being uploaded */}
                <img src={u.preview} alt="" className="h-full w-full object-contain p-1.5 opacity-50 blur-[1px]" />
                <div className="absolute inset-x-2 bottom-2 flex flex-col gap-1 rounded-lg bg-white/95 px-2 py-1.5 shadow-[0_1px_4px_rgb(0_0_0/0.1)]">
                  <span className="flex justify-between text-[10px] font-medium text-ink-soft tabular-nums">
                    <span>Uploading</span>
                    <span>{Math.round(u.progress * 100)}%</span>
                  </span>
                  <span className="h-1 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-berry transition-[width] duration-200" style={{ width: `${Math.max(4, u.progress * 100)}%` }} />
                  </span>
                </div>
              </li>
            ))}

            {!full && (
              <li>
                <button
                  type="button"
                  onClick={() => (uploadsEnabled ? pick() : setShowLink(true))}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-xs text-muted transition-colors hover:border-berry/50 hover:bg-blush-soft/50 hover:text-ink"
                >
                  <Plus className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                  Add more
                </button>
              </li>
            )}
          </ul>
        )}

        {errors.length > 0 && (
          <div role="alert" className="flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
            <ul className="flex-1 space-y-0.5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            <button type="button" onClick={() => setErrors([])} aria-label="Dismiss" className="-mr-1 rounded p-0.5 hover:bg-white/60">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        )}

        {showLink ? (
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
                    addLink();
                  }
                }}
                placeholder="/images/scenes/marine-collagen.jpg or https://…"
                className={input}
              />
              <button type="button" onClick={addLink} disabled={full} className={`${buttonSecondary} shrink-0`}>
                Add
              </button>
              {uploadsEnabled && (
                <button type="button" onClick={() => setShowLink(false)} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-blush-soft hover:text-ink">
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setShowLink(true)} className="inline-flex w-fit items-center gap-1.5 text-xs text-muted hover:text-ink">
            <Link2 className="h-3.5 w-3.5" aria-hidden />
            Or add an image by link
          </button>
        )}
      </Card>

        {dropActive && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-berry bg-white/90 text-berry-deep backdrop-blur-[2px]">
            <CloudUpload className="h-8 w-8" strokeWidth={1.6} aria-hidden />
            <p className="text-sm font-medium">{full ? `Already ${MAX_IMAGES} images` : "Drop to upload"}</p>
          </div>
        )}
    </div>
  );
}

function Highlights({ initial }: { initial: Highlight[] }) {
  const [rows, setRows] = useState(initial.length ? initial.map((h, i) => ({ ...h, key: i })) : [{ title: "", text: "", key: 0 }]);
  return (
    <Panel icon={Sparkles} title="Highlights" text="Short selling points shown as cards on the product page. Up to 6.">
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
  // Keep values the product already has, even if they're no longer offered.
  const all = [...options, ...selected.filter((s) => !options.includes(s))];
  if (all.length === 0) return <p className="text-xs text-faint">None set up yet.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {all.map((o) => (
        <label key={o} className="cursor-pointer">
          <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="peer sr-only" />
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs text-ink-soft transition-colors peer-checked:border-berry peer-checked:bg-mint peer-checked:font-medium peer-checked:text-berry-deep peer-checked:[&>svg]:block peer-focus-visible:ring-4 peer-focus-visible:ring-berry/15 hover:border-ink">
            <Check className="hidden h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
            {o}
          </span>
        </label>
      ))}
    </div>
  );
}

function ShopPreview({
  name,
  tagline,
  price,
  salePercent,
  image,
  category,
}: {
  name: string;
  tagline: string;
  price: string;
  salePercent?: string;
  image?: string;
  category?: string;
}) {
  const amount = Number(price);
  const off = Number(salePercent);
  const onSale = price !== "" && amount >= 0 && Number.isInteger(off) && off >= 1 && off <= 90;
  const salePrice = onSale ? Math.round(amount * (1 - off / 100) * 100) / 100 : null;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="relative aspect-[4/3] bg-[#fafaf6]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- any admin-supplied URL, not only allowed hosts
          <img src={image} alt="" className="h-full w-full object-contain p-4" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 text-faint">
            <ImageIcon className="h-8 w-8" strokeWidth={1.3} aria-hidden />
            <span className="text-[11px]">Main photo shows here</span>
          </div>
        )}
        {category && <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-medium text-ink-soft shadow-[0_1px_3px_rgb(0_0_0/0.08)]">{category}</span>}
        {onSale && <span className="absolute top-2.5 right-2.5 rounded-md bg-sun px-1.5 py-0.5 text-[10px] font-medium text-wine">SAVE {off}%</span>}
      </div>
      <div className="flex flex-col gap-0.5 border-t border-line-soft px-3.5 py-3">
        <p className={`truncate text-[13px] font-medium ${name ? "text-ink" : "text-faint"}`}>{name || "Product name"}</p>
        {tagline && <p className="truncate text-[11px] text-muted">{tagline}</p>}
        <p className="mt-1 flex items-baseline gap-1.5 text-[13px] font-medium text-berry-deep tabular-nums">
          {salePrice !== null ? (
            <>
              S${salePrice.toFixed(2)}
              <s className="font-normal text-faint">S${amount.toFixed(2)}</s>
            </>
          ) : price !== "" && amount >= 0 ? (
            `S$${amount.toFixed(2)}`
          ) : (
            <span className="font-normal text-muted">Price coming soon</span>
          )}
        </p>
      </div>
    </div>
  );
}

function Checklist({ items }: { items: { label: string; done: boolean; optional?: boolean }[] }) {
  const required = items.filter((i) => !i.optional);
  const doneCount = required.filter((i) => i.done).length;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-ink-soft">Ready to publish</span>
        <span className="text-muted tabular-nums">
          {doneCount} of {required.length}
        </span>
      </div>
      <span className="h-1.5 overflow-hidden rounded-full bg-line-soft">
        <span className="block h-full rounded-full bg-berry transition-[width] duration-300" style={{ width: `${(doneCount / required.length) * 100}%` }} />
      </span>
      <ul className="flex flex-col gap-1.5">
        {items.map((i) => (
          <li key={i.label} className={`flex items-center gap-2 text-xs ${i.done ? "text-ink" : "text-muted"}`}>
            <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${i.done ? "bg-berry text-white" : "border border-line bg-white"}`}>
              {i.done && <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden />}
            </span>
            {i.label}
            {i.optional && <span className="text-faint">(optional)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProductForm({
  product,
  certificates,
  categories,
  options,
  uploadsEnabled,
}: {
  product?: CatalogProduct;
  certificates?: Certificate[];
  categories: Category[];
  options: { dietary: string[]; certifications: string[]; formats: string[] };
  uploadsEnabled: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(product));
  const [tagline, setTagline] = useState(product?.tagline ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [categoryId, setCategoryId] = useState(product?.categoryId != null ? String(product.categoryId) : "");
  const [price, setPrice] = useState(product?.price != null ? String(product.price) : "");
  const [saleOn, setSaleOn] = useState(Boolean(product?.sale));
  const [salePercent, setSalePercent] = useState(product?.sale ? String(product.sale.percentOff) : "");
  const [saleLabel, setSaleLabel] = useState(product?.sale?.label ?? "");
  const [saleEndsOn, setSaleEndsOn] = useState(product?.sale?.endsOn ?? "");
  const [status, setStatus] = useState(product?.status ?? "draft");
  const [certsBusy, setCertsBusy] = useState(false);

  const category = categories.find((c) => String(c.id) === categoryId)?.name;
  const checklist = [
    { label: "Product name", done: name.trim() !== "" },
    { label: "Category", done: categoryId !== "" },
    { label: "At least one photo", done: images.length > 0 },
    { label: "Description", done: description.trim() !== "" },
    { label: "Price", done: price !== "", optional: true },
  ];

  return (
    <form action={action} className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="flex min-w-0 flex-col gap-4">
        <Panel icon={FileText} title="Basic details" text="The name and words shoppers see first.">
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
          <div className="grid gap-4 sm:grid-cols-2">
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
              <input id="p-tagline" name="tagline" maxLength={120} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="e.g. Beauty from within, every day." className={input} />
            </Field>
          </div>
          <Field label="Description" htmlFor="p-desc" hint={`${description.length} / 1000`}>
            <textarea
              id="p-desc"
              name="description"
              rows={4}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What it is and who it’s for."
              className={textarea}
            />
          </Field>
        </Panel>

        <Images images={images} setImages={setImages} uploadsEnabled={uploadsEnabled} />

        <ProductCertificatesField existing={certificates} uploadsEnabled={uploadsEnabled} onBusyChange={setCertsBusy} />

        <Panel icon={ClipboardList} title="Product information" text="Printed on the label and shown on the product page.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Format" htmlFor="p-format">
              <select id="p-format" name="format" defaultValue={product?.format ?? ""} className={input}>
                <option value="">Choose…</option>
                {[...options.formats, ...(product?.format && !options.formats.includes(product.format) ? [product.format] : [])].map((f) => (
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
          <Field label="How to use" htmlFor="p-how">
            <textarea id="p-how" name="howToUse" rows={3} maxLength={600} defaultValue={product?.howToUse} placeholder="e.g. Take 2 gummies daily." className={textarea} />
          </Field>
          <Field label="Allergens" htmlFor="p-contains" hint="Leave blank if none">
            <input id="p-contains" name="contains" maxLength={120} defaultValue={product?.contains} placeholder="e.g. Fish" className={input} />
          </Field>
        </Panel>

        <Panel
          icon={BadgeCheck}
          title="Badges"
          text="Tick what applies. Shown as badges on the product page."
          aside={
            <Link href="/admin/product-options" target="_blank" className="mt-1.5 shrink-0 text-xs font-medium text-berry hover:text-ink">
              Manage options ↗
            </Link>
          }
        >
          <div className="grid gap-4 sm:grid-cols-[140px_1fr] sm:items-start">
            <p className="text-[13px] font-medium text-ink sm:pt-1.5">Dietary</p>
            <Checks name="dietary" options={options.dietary} selected={product?.dietary ?? []} />
            <hr className="border-line-soft sm:col-span-2" />
            <p className="text-[13px] font-medium text-ink sm:pt-1.5">Certifications</p>
            <Checks name="certifications" options={options.certifications} selected={product?.certifications ?? []} />
          </div>
        </Panel>

        <Highlights initial={product?.highlights ?? []} />
      </div>

      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4 p-5">
          <PanelHead icon={Eye} title="Shop preview" text="How the card looks in the shop." />
          <ShopPreview name={name} tagline={tagline} price={price} salePercent={saleOn ? salePercent : ""} image={images[0]} category={category} />
          <Checklist items={checklist} />
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <PanelHead icon={ToggleRight} title="Status" />
          <div role="radiogroup" aria-label="Status" className="grid grid-cols-2 gap-1 rounded-lg bg-blush-soft p-1">
            {(["draft", "active"] as const).map((s) => (
              <label key={s} className="cursor-pointer">
                <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} className="peer sr-only" />
                <span className="flex h-8 items-center justify-center gap-1.5 rounded-md text-[13px] text-ink-soft transition-colors peer-checked:bg-white peer-checked:font-medium peer-checked:text-ink peer-checked:shadow-[0_1px_2px_rgb(0_0_0/0.08)] peer-focus-visible:ring-2 peer-focus-visible:ring-berry/30">
                  <span className={`h-1.5 w-1.5 rounded-full ${s === "draft" ? "bg-faint" : "bg-success"}`} aria-hidden />
                  {s === "draft" ? "Draft" : "Active"}
                </span>
              </label>
            ))}
          </div>
          <p className="text-xs text-muted">{status === "draft" ? "Hidden from shoppers while you finish it." : "Visible in the shop."}</p>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <PanelHead icon={FolderTree} title="Organise" />
          <Field label="Category" htmlFor="p-cat">
            <select id="p-cat" name="categoryId" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={input}>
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
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <PanelHead icon={CircleDollarSign} title="Price and delivery" />
          <Field label="Price (SGD)" htmlFor="p-price" hint="Leave blank to show “Price coming soon”">
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-muted">S$</span>
              <input
                id="p-price"
                name="price"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className={`${input} pl-9`}
              />
            </div>
          </Field>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-[13px] text-ink">In stock</span>
            <input type="checkbox" name="inStock" defaultChecked={product?.inStock ?? true} className="peer sr-only" />
            <span className="relative h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-berry peer-focus-visible:ring-4 peer-focus-visible:ring-berry/15 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
          </label>
          <Field label="Delivery time" htmlFor="p-delivery-time" hint="Optional. Shown on the product page.">
            <input id="p-delivery-time" name="deliveryTime" maxLength={120} defaultValue={product?.deliveryTime} placeholder="e.g. 2–4 business days" className={input} />
          </Field>
          <Field label="Packed weight (grams)" htmlFor="p-weight" hint="One bottle or tub, including packaging. Used for overseas delivery. Leave blank to estimate from the size.">
            <input
              id="p-weight"
              name="weightGrams"
              type="number"
              inputMode="numeric"
              min={1}
              max={5000}
              step={1}
              defaultValue={product?.weightGrams ? String(product.weightGrams) : ""}
              placeholder="e.g. 220"
              className={input}
            />
          </Field>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <PanelHead icon={Tag} title="Sale" text="Shows a sale price in the shop and on /shop?sale=1." />
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-[13px] text-ink">Put this product on sale</span>
            <input type="checkbox" name="saleOn" checked={saleOn} onChange={(e) => setSaleOn(e.target.checked)} className="peer sr-only" />
            <span className="relative h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-berry peer-focus-visible:ring-4 peer-focus-visible:ring-berry/15 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
          </label>
          {saleOn && (
            <>
              <Field label="Percent off" htmlFor="p-sale-percent" hint="Whole number from 1 to 90">
                <div className="relative">
                  <input
                    id="p-sale-percent"
                    name="salePercent"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={90}
                    step={1}
                    required
                    value={salePercent}
                    onChange={(e) => setSalePercent(e.target.value)}
                    placeholder="20"
                    className={`${input} pr-8`}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-muted">%</span>
                </div>
              </Field>
              <Field label="Sale label" htmlFor="p-sale-label" hint="Optional. Shown on the product page, e.g. Launch offer">
                <input id="p-sale-label" name="saleLabel" maxLength={40} value={saleLabel} onChange={(e) => setSaleLabel(e.target.value)} placeholder="Sale" className={input} />
              </Field>
              <Field label="Ends on" htmlFor="p-sale-ends" hint="Optional. Last day of the sale, Singapore time. After this date shoppers pay the regular price.">
                <input id="p-sale-ends" name="saleEndsOn" type="date" value={saleEndsOn} onChange={(e) => setSaleEndsOn(e.target.value)} className={input} />
              </Field>
              {price !== "" && Number(price) >= 0 && Number.isInteger(Number(salePercent)) && Number(salePercent) >= 1 && Number(salePercent) <= 90 && (
                <p className="text-xs text-muted">
                  Shoppers pay S${(Math.round(Number(price) * (1 - Number(salePercent) / 100) * 100) / 100).toFixed(2)} instead of S${Number(price).toFixed(2)}.
                </p>
              )}
            </>
          )}
        </Card>

        <FormMessage state={state} />
        <div className="flex gap-2">
          <Link href={product ? `/admin/products/${product.id}` : "/admin/products"} className={`${buttonSecondary} flex-1`}>
            Cancel
          </Link>
          <button type="submit" disabled={pending || certsBusy} title={certsBusy ? "Wait for the certificate uploads to finish" : undefined} className={`${buttonPrimary} flex-[2]`}>
            {pending ? "Saving…" : product ? "Save changes" : status === "active" ? "Publish product" : "Save draft"}
          </button>
        </div>
      </div>
    </form>
  );
}
