"use client";

import { useActionState, useRef, useState } from "react";
import { ExternalLink, FileText, ImageIcon, Lock, Trash2, Upload } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { deleteCertificate, requestCertificateUpload, saveCertificate } from "@/app/admin/(portal)/certificate-actions";
import type { Certificate } from "@/lib/certificates";
import { Card, FormMessage, input } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import { Tooltip } from "./tooltip";

const TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX_BYTES = 10 * 1024 * 1024;

const fileSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" });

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

function CertificateRow({ c, today }: { c: Certificate; today: string }) {
  const [state, remove, deleting] = useActionState<FormState, FormData>(deleteCertificate, {});
  const isPdf = c.contentType === "application/pdf";
  const expired = c.validUntil !== null && c.validUntil < today;
  return (
    <li className={`flex flex-col gap-2 py-3 ${deleting ? "opacity-50" : ""}`}>
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isPdf ? "bg-danger-soft text-danger" : "bg-tint-sky text-navy"}`}>
          {isPdf ? <FileText className="h-5 w-5" strokeWidth={1.7} aria-hidden /> : <ImageIcon className="h-5 w-5" strokeWidth={1.7} aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[13px] font-medium text-ink">{c.title}</span>
            {expired && <span className="shrink-0 rounded-full bg-sun/50 px-2 py-0.5 text-[10px] font-medium text-[#8a5a00]">Expired</span>}
          </span>
          <span className="block truncate text-[11px] text-muted">
            {c.fileName} · {fileSize(c.sizeBytes)}
            {c.validUntil && ` · Valid until ${day(c.validUntil)}`}
          </span>
        </span>
        <Tooltip label="Open" side="top">
          <a
            href={`/api/certificates/${c.id}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${c.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-blush-soft hover:text-ink"
          >
            <ExternalLink className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          </a>
        </Tooltip>
        <form id={`del-cert-${c.id}`} action={remove}>
          <input type="hidden" name="id" value={c.id} />
        </form>
        <ConfirmDialog
          title={`Delete “${c.title}”?`}
          message="The file is removed for good. Customers who were approved will no longer see it."
          confirmLabel="Delete certificate"
          formId={`del-cert-${c.id}`}
          trigger={(open) => (
            <Tooltip label="Delete" side="top">
              <button type="button" onClick={open} aria-label={`Delete ${c.title}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger">
                <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </button>
            </Tooltip>
          )}
        />
      </div>
      {state.error && <FormMessage state={{ error: state.error }} />}
    </li>
  );
}

function UploadForm({ productId }: { productId: string }) {
  const [title, setTitle] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<FormState>({});
  const fileInput = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) return setResult({ error: "Use a PDF, JPG or PNG file." });
    if (f.size > MAX_BYTES) return setResult({ error: "Certificates must be 10 MB or smaller." });
    setResult({});
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 80));
  };

  const upload = async () => {
    if (!file || !title.trim()) return;
    setProgress(0);
    setResult({});
    try {
      const ticket = await requestCertificateUpload(productId, file.type, file.size);
      if ("error" in ticket) throw new Error(ticket.error);
      await putFile(ticket.uploadUrl, file, setProgress);
      const saved = await saveCertificate({ productId, key: ticket.key, title, fileName: file.name, contentType: file.type, size: file.size, validUntil });
      setResult(saved);
      if (saved.ok) {
        setTitle("");
        setValidUntil("");
        setFile(null);
      }
    } catch (e) {
      setResult({ error: e instanceof Error && e.message !== "upload failed" ? e.message : "The file didn't upload. Check your connection and try again." });
    } finally {
      setProgress(null);
    }
  };

  const busy = progress !== null;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-line bg-[#fafaf6] p-4">
      <input ref={fileInput} type="file" accept={TYPES.join(",")} hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ""))} />
      <button
        type="button"
        disabled={busy}
        onClick={() => fileInput.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
        className="flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5 text-left transition-colors hover:border-ink"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blush-soft text-berry">
          <Upload className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-ink">{file ? file.name : "Choose a file or drop it here"}</span>
          <span className="block text-[11px] text-muted">{file ? fileSize(file.size) : "PDF, JPG or PNG · up to 10 MB"}</span>
        </span>
        {file && <span className="text-xs font-medium text-berry">Change</span>}
      </button>
      <div className="grid gap-2 sm:grid-cols-[1fr_170px]">
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Name, e.g. Halal certificate" aria-label="Certificate name" className={input} />
        <input
          type="date"
          value={validUntil}
          onChange={(e) => setValidUntil(e.target.value)}
          aria-label="Valid until (optional)"
          title="Valid until (optional)"
          className={`${input} ${validUntil ? "" : "text-faint"}`}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-muted">Expiry date is optional.</span>
        <button
          type="button"
          onClick={upload}
          disabled={!file || !title.trim() || busy}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-berry-deep px-4 text-[13px] font-medium text-white transition-colors hover:bg-ink disabled:bg-line disabled:text-muted"
        >
          {busy ? `Uploading ${Math.round((progress ?? 0) * 100)}%` : "Add certificate"}
        </button>
      </div>
      {busy && (
        <span className="h-1 overflow-hidden rounded-full bg-line">
          <span className="block h-full rounded-full bg-berry transition-[width]" style={{ width: `${Math.max(4, (progress ?? 0) * 100)}%` }} />
        </span>
      )}
      <FormMessage state={result} />
    </div>
  );
}

export function CertificateManager({ productId, certificates, uploadsEnabled, today }: { productId: string; certificates: Certificate[]; uploadsEnabled: boolean; today: string }) {
  return (
    <Card className="flex flex-col gap-4 p-5 md:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-mint/60 text-berry-deep">
          <Lock className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
        <div>
          <h2 className="text-[15px] leading-8 font-medium text-ink">Certificates ({certificates.length})</h2>
          <p className="-mt-1 text-xs text-muted">Private. Customers can ask to see them on the product page; they open only after you approve.</p>
        </div>
      </div>
      {certificates.length > 0 && (
        <ul className="divide-y divide-line-soft">
          {certificates.map((c) => (
            <CertificateRow key={c.id} c={c} today={today} />
          ))}
        </ul>
      )}
      {uploadsEnabled ? <UploadForm productId={productId} /> : <p className="text-xs text-muted">File upload isn&apos;t set up yet (AWS S3).</p>}
    </Card>
  );
}
