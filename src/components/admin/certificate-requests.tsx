"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Check, CheckCircle2, Clock, FileBadge, Inbox, X, XCircle } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { approveRequest, declineRequest, revokeRequest } from "@/app/admin/(portal)/certificate-actions";
import type { CertificateRequest, RequestStatus } from "@/lib/certificates";
import { Card, FormMessage, PageHeader, input, sgDate } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import { Pagination } from "./pagination";
import { SearchBox } from "./table-toolbar";

const perPage = 10;

const statusStyle: Record<RequestStatus, { label: string; cls: string; dot: string }> = {
  pending: { label: "Waiting", cls: "bg-sun/50 text-ink", dot: "bg-[#c98a12]" },
  approved: { label: "Approved", cls: "bg-success-soft text-success", dot: "bg-success" },
  declined: { label: "Declined", cls: "bg-blush text-ink-soft", dot: "bg-faint" },
};

function daysLeft(iso: string, now: number) {
  const d = Math.ceil((new Date(iso).getTime() - now) / 86_400_000);
  return d <= 0 ? "Access ended" : d === 1 ? "1 day left" : `${d} days left`;
}

function RequestCard({ r, now }: { r: CertificateRequest; now: number }) {
  const [approveState, approve, approving] = useActionState<FormState, FormData>(approveRequest, {});
  const [declineState, decline, declining] = useActionState<FormState, FormData>(declineRequest, {});
  const [revokeState, revoke, revoking] = useActionState<FormState, FormData>(revokeRequest, {});
  const [declineOpen, setDeclineOpen] = useState(false);
  const busy = approving || declining || revoking;
  const s = statusStyle[r.status];
  const accessOpen = r.status === "approved" && r.accessUntil && new Date(r.accessUntil).getTime() > now;
  const error = approveState.error || declineState.error || revokeState.error;

  return (
    <li className={`flex flex-col gap-3 px-5 py-4 md:px-6 ${busy ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap">
        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line bg-[#fafaf6]">
          {r.product.image && (
            // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails from any image host
            <img src={r.product.image} alt="" className="h-full w-full object-contain p-1" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/admin/customers/${r.customer.id}`} className="text-[14px] font-medium text-ink hover:text-berry">
              {r.customer.name || r.customer.email}
            </Link>
            <span className="text-xs text-muted">wants to see certificates for</span>
            <Link href={`/admin/products/${r.product.id}`} className="text-[13px] font-medium text-ink underline decoration-line underline-offset-2 hover:text-berry">
              {r.product.name}
            </Link>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {r.customer.email} · {sgDate(r.createdAt, true)}
          </p>
          {r.message && <p className="mt-2 rounded-lg bg-blush-soft/70 px-3 py-2 text-[13px] text-ink-soft">“{r.message}”</p>}
          {r.status !== "pending" && (
            <p className="mt-2 text-xs text-muted">
              {r.status === "approved" ? "Approved" : "Declined"} by {r.decidedBy ?? "staff"}
              {r.decidedAt && ` · ${sgDate(r.decidedAt)}`}
              {r.status === "approved" && r.accessUntil && ` · ${daysLeft(r.accessUntil, now)}`}
              {r.status === "declined" && r.reply && ` · “${r.reply}”`}
            </p>
          )}
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${s.cls}`}>
          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
          {s.label}
        </span>
      </div>

      {r.status === "pending" && !declineOpen && (
        <div className="flex flex-wrap gap-2 sm:pl-[60px]">
          <form action={approve}>
            <input type="hidden" name="id" value={r.id} />
            <button type="submit" disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-berry-deep px-4 text-[13px] font-medium text-white hover:bg-ink disabled:opacity-60">
              <Check className="h-4 w-4" strokeWidth={2} aria-hidden />
              {approving ? "Approving…" : "Approve"}
            </button>
          </form>
          <button
            type="button"
            onClick={() => setDeclineOpen(true)}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-4 text-[13px] text-ink hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden />
            Decline
          </button>
        </div>
      )}

      {r.status === "pending" && declineOpen && (
        <form action={decline} className="flex flex-col gap-2 sm:pl-[60px]">
          <input type="hidden" name="id" value={r.id} />
          <input name="reply" maxLength={300} autoFocus placeholder="Reason the customer will see (optional)" aria-label="Reason" className={input} />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="inline-flex h-9 items-center rounded-lg bg-danger px-4 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-60">
              {declining ? "Declining…" : "Decline request"}
            </button>
            <button type="button" onClick={() => setDeclineOpen(false)} className="h-9 rounded-lg px-3 text-[13px] text-muted hover:bg-blush-soft hover:text-ink">
              Cancel
            </button>
          </div>
        </form>
      )}

      {accessOpen && (
        <div className="sm:pl-[60px]">
          <form id={`revoke-${r.id}`} action={revoke}>
            <input type="hidden" name="id" value={r.id} />
          </form>
          <ConfirmDialog
            title="End access?"
            message={`${r.customer.name || r.customer.email} won't be able to open the certificates any more.`}
            confirmLabel="End access"
            formId={`revoke-${r.id}`}
            trigger={(open) => (
              <button type="button" onClick={open} className="text-xs font-medium text-muted underline underline-offset-2 hover:text-danger">
                End access early
              </button>
            )}
          />
        </div>
      )}
      {error && <FormMessage state={{ error }} />}
    </li>
  );
}

function Stat({ label, value, icon: Icon, tint }: { label: string; value: number; icon: React.ElementType; tint: string }) {
  return (
    <Card className="flex items-center gap-3.5 p-4">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
      </span>
      <span>
        <span className="block text-xs text-muted">{label}</span>
        <span className="block text-xl leading-tight font-medium text-ink tabular-nums">{value}</span>
      </span>
    </Card>
  );
}

export function CertificateRequests({ requests, now }: { requests: CertificateRequest[]; now: number }) {
  const [view, setView] = useState<RequestStatus | "all">("pending");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const count = (s: RequestStatus) => requests.filter((r) => r.status === s).length;
  const needle = q.trim().toLowerCase();
  const matching = requests.filter(
    (r) => (view === "all" || r.status === view) && (!needle || `${r.customer.name} ${r.customer.email} ${r.product.name}`.toLowerCase().includes(needle)),
  );
  const pageCount = Math.max(1, Math.ceil(matching.length / perPage));
  const current = Math.min(page, pageCount);
  const shown = matching.slice((current - 1) * perPage, current * perPage);

  return (
    <>
      <PageHeader title="Certificate requests" text="Customers ask to see a product's certificates. Approve to let them open the files for 30 days." />
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Waiting" value={count("pending")} icon={Clock} tint="bg-sun/50 text-[#8a5a00]" />
        <Stat label="Approved" value={count("approved")} icon={CheckCircle2} tint="bg-success-soft text-success" />
        <Stat label="Declined" value={count("declined")} icon={XCircle} tint="bg-blush text-ink-soft" />
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
          <div role="group" aria-label="Show" className="flex w-fit rounded-lg border border-line bg-white p-0.5 text-[12px]">
            {(
              [
                ["pending", `Waiting (${count("pending")})`],
                ["approved", "Approved"],
                ["declined", "Declined"],
                ["all", "All"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => {
                  setView(v);
                  setPage(1);
                }}
                className={`h-7 rounded-md px-2.5 font-medium transition-colors ${view === v ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <SearchBox
            placeholder="Find a customer or product"
            aria-label="Find a customer or product"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush-soft text-muted">
              {view === "pending" ? <Inbox className="h-5 w-5" strokeWidth={1.6} aria-hidden /> : <FileBadge className="h-5 w-5" strokeWidth={1.6} aria-hidden />}
            </span>
            <p className="text-[13px] font-medium text-ink">{view === "pending" && !needle ? "No requests waiting" : "No requests here"}</p>
            <p className="max-w-[320px] text-xs text-muted">Requests appear when a customer taps “Request certificates” on a product page. Upload certificates on each product first.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line-soft">
            {shown.map((r) => (
              <RequestCard key={r.id} r={r} now={now} />
            ))}
          </ul>
        )}
        <Pagination page={current} pageCount={pageCount} total={matching.length} perPage={perPage} onPage={setPage} />
      </Card>
    </>
  );
}
