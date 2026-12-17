"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, FileBadge, FileText, ImageIcon, Lock, Plus, Trash2, Upload } from "lucide-react";
import { discardStagedCertificate, requestStagedCertificateUpload } from "@/app/admin/(portal)/certificate-actions";
import type { Certificate } from "@/lib/certificates";
import { buttonPrimary, Card, input } from "./admin-ui";
import { Tooltip } from "./tooltip";

const TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX_BYTES = 10 * 1024 * 1024;

const fileSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });
const nameFrom = (file: string) => file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 80);

type Staged = { id: string; key: string | null; title: string; fileName: string; contentType: string; size: number; validUntil: string; progress: number; error?: string };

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

function FileIcon({ type }: { type: string }) {
  const pdf = type === "application/pdf";
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${pdf ? "bg-danger-soft text-danger" : "bg-tint-sky text-navy"}`}>
      {pdf ? <FileText className="h-5 w-5" strokeWidth={1.7} aria-hidden /> : <ImageIcon className="h-5 w-5" strokeWidth={1.7} aria-hidden />}
    </span>
  );
}

/**
 * Certificates on the product form. Files upload to private storage straight away and are
 * linked to the product when the form is saved (a new product has no id until then).
 */
export function ProductCertificatesField({ existing = [], uploadsEnabled, onBusyChange }: { existing?: Certificate[]; uploadsEnabled: boolean; onBusyChange?: (busy: boolean) => void }) {
  const [items, setItems] = useState<Staged[]>([]);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const queue = useRef(Promise.resolve());

  const patch = (id: string, change: Partial<Staged>) => setItems((list) => list.map((x) => (x.id === id ? { ...x, ...change } : x)));

  const add = (files: FileList | File[]) => {
    setError("");
    for (const file of Array.from(files)) {
      if (!TYPES.includes(file.type)) {
        setError(`${file.name}: use a PDF, JPG or PNG file.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError(`${file.name}: certificates must be 10 MB or smaller.`);
        continue;
      }
      const id = crypto.randomUUID();
      setItems((list) => [...list, { id, key: null, title: nameFrom(file.name), fileName: file.name, contentType: file.type, size: file.size, validUntil: "", progress: 0 }]);
      // One upload at a time keeps the progress bars readable.
      queue.current = queue.current.then(async () => {
        try {
          const ticket = await requestStagedCertificateUpload(file.type, file.size);
          if ("error" in ticket) throw new Error(ticket.error);
          await putFile(ticket.uploadUrl, file, (p) => patch(id, { progress: p }));
          patch(id, { key: ticket.key, progress: 1 });
        } catch (e) {
          patch(id, { error: e instanceof Error && e.message !== "upload failed" ? e.message : "Didn't upload. Remove it and try again." });
        }
      });
    }
  };

  const remove = (item: Staged) => {
    setItems((list) => list.filter((x) => x.id !== item.id));
    if (item.key) discardStagedCertificate(item.key).catch(() => {});
  };

  const ready = items.filter((i) => i.key && !i.error);
  const uploading = items.some((i) => !i.key && !i.error);
  useEffect(() => onBusyChange?.(uploading), [uploading, onBusyChange]);

  const empty = existing.length === 0 && items.length === 0;
  const pick = () => picker.current?.click();
  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      add(e.dataTransfer.files);
    },
  };

  return (
    <Card className="flex flex-col gap-4 p-5 md:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-mint/60 text-berry-deep">
          <FileBadge className="h-4 w-4" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] leading-8 font-medium text-ink">Certificates</h2>
          <p className="-mt-1 text-[13px] text-ink-soft">Halal, lab tests and so on. Customers request access on the product page and see them once you approve.</p>
        </div>
        <span className="mt-1.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-medium text-berry-deep">
          <Lock className="h-3 w-3" aria-hidden />
          Private
        </span>
      </div>

      {/* Sent with the form; the server links these files to the product on save. */}
      <input
        type="hidden"
        name="certificates"
        value={JSON.stringify(ready.map(({ key, title, fileName, contentType, size, validUntil }) => ({ key, title, fileName, contentType, size, validUntil })))}
      />

      {existing.length > 0 && (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {existing.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-3.5 py-3">
              <FileIcon type={c.contentType} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{c.title}</span>
                <span className="block truncate text-xs text-ink-soft">
                  {c.fileName} · {fileSize(c.sizeBytes)}
                  {c.validUntil && ` · Valid until ${day(c.validUntil)}`}
                </span>
              </span>
              <Tooltip label="Open" side="top">
                <a href={`/api/certificates/${c.id}`} target="_blank" rel="noreferrer" aria-label={`Open ${c.title}`} className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft hover:bg-blush-soft hover:text-ink">
                  <ExternalLink className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                </a>
              </Tooltip>
            </li>
          ))}
          <li className="bg-[#fafaf6] px-3.5 py-2.5 text-xs text-ink-soft">To delete a saved certificate, use the product&apos;s details page.</li>
        </ul>
      )}

      {items.length > 0 && (
        <ul className="flex flex-col gap-3">
          {items.map((it) => (
            <li key={it.id} className={`flex flex-col gap-3 rounded-xl border p-4 ${it.error ? "border-danger/40 bg-danger-soft/40" : "border-line bg-white shadow-[0_1px_3px_rgb(0_0_0/0.04)]"}`}>
              <div className="flex items-center gap-3">
                <FileIcon type={it.contentType} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{it.fileName}</span>
                  {it.error ? (
                    <span className="block text-xs text-danger">{it.error}</span>
                  ) : it.key ? (
                    <span className="flex items-center gap-1 text-xs text-ink-soft">
                      <CheckCircle2 className="h-3.5 w-3.5 text-berry-deep" strokeWidth={2} aria-hidden />
                      <span className="font-medium text-berry-deep">Uploaded</span>· {fileSize(it.size)} · added to the product when you save
                    </span>
                  ) : (
                    <span className="block text-xs text-ink-soft">Uploading… {Math.round(it.progress * 100)}%</span>
                  )}
                </span>
                <Tooltip label="Remove" side="top">
                  <button type="button" onClick={() => remove(it)} aria-label={`Remove ${it.fileName}`} className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft hover:bg-danger-soft hover:text-danger">
                    <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  </button>
                </Tooltip>
              </div>
              {!it.key && !it.error && (
                <span className="h-1.5 overflow-hidden rounded-full bg-line">
                  <span className="block h-full rounded-full bg-berry transition-[width]" style={{ width: `${Math.max(4, it.progress * 100)}%` }} />
                </span>
              )}
              {!it.error && (
                <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-ink">Certificate name</span>
                    <input value={it.title} onChange={(e) => patch(it.id, { title: e.target.value })} maxLength={80} placeholder="e.g. Halal certificate" className={input} />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-ink">
                      Valid until <span className="font-normal text-muted">(optional)</span>
                    </span>
                    <input type="date" value={it.validUntil} onChange={(e) => patch(it.id, { validUntil: e.target.value })} className={input} />
                  </label>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {uploadsEnabled ? (
        <>
          <input ref={picker} type="file" accept={TYPES.join(",")} multiple hidden onChange={(e) => (e.target.files && add(e.target.files), (e.target.value = ""))} />
          {empty ? (
            <div
              {...dropProps}
              className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-colors ${dragging ? "border-berry bg-mint/30" : "border-line bg-[linear-gradient(180deg,var(--color-blush-soft),transparent)]"}`}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-berry shadow-[0_2px_8px_rgb(0_0_0/0.06)]">
                <FileBadge className="h-6 w-6" strokeWidth={1.7} aria-hidden />
              </span>
              <div>
                <p className="text-[15px] font-medium text-ink">Drag certificates here</p>
                <p className="mt-1 text-xs text-ink-soft">PDF, JPG or PNG · up to 10 MB each · you can add several</p>
              </div>
              <button type="button" onClick={pick} className={`${buttonPrimary} mt-1 rounded-full px-5`}>
                <Upload className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                Choose files
              </button>
            </div>
          ) : (
            <div
              {...dropProps}
              className={`flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed px-4 py-3.5 transition-colors ${dragging ? "border-berry bg-mint/30" : "border-line bg-[#fafaf6]"}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-berry shadow-[0_1px_4px_rgb(0_0_0/0.06)]">
                <Upload className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">Add more certificates</span>
                <span className="block text-xs text-ink-soft">Drop files here · PDF, JPG or PNG · up to 10 MB each</span>
              </span>
              <button type="button" onClick={pick} className={`${buttonPrimary} rounded-full px-4`}>
                <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                Add files
              </button>
            </div>
          )}
          {uploading && <p className="text-xs font-medium text-ink-soft">Wait for uploads to finish before saving.</p>}
        </>
      ) : (
        <p className="text-[13px] text-ink-soft">File upload isn&apos;t set up yet (AWS S3).</p>
      )}
      {error && <p className="text-[13px] text-danger">{error}</p>}
    </Card>
  );
}
