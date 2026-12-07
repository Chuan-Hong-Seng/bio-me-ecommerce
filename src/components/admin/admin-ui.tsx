import type { OrderStatus } from "@/lib/account-data";

export const sgDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Singapore",
  });

export const money = (v: number) => `S$${v.toLocaleString("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const statusStyle: Record<OrderStatus, string> = {
  pending: "bg-sun/60 text-ink",
  confirmed: "bg-mint text-ink",
  shipped: "bg-blush text-berry-deep",
  delivered: "bg-success-soft text-success",
  cancelled: "bg-danger-soft text-danger",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyle[status]}`}>{status}</span>;
}

export function PageHeader({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-medium tracking-[-0.01em] text-ink md:text-[22px]">{title}</h1>
        {text && <p className="text-[13px] text-muted">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line/70 bg-white shadow-[0_1px_2px_rgb(28_28_26/0.04)] ${className}`}>{children}</div>;
}

export function TableSkeleton() {
  return (
    <Card className="flex flex-col gap-3 p-5" aria-busy="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-5 animate-pulse rounded bg-blush-soft" />
      ))}
    </Card>
  );
}

export const th = "px-4 py-3 text-left text-xs font-medium text-muted";
export const td = "px-4 py-3.5 text-[13px] text-ink";

/** Form controls shared by the catalogue pages. */
export const input =
  "h-10 w-full rounded-lg border border-line bg-white px-3 text-[13px] text-ink placeholder:text-faint transition-colors focus:border-berry focus:outline-none focus:ring-4 focus:ring-berry/10";
export const textarea =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink placeholder:text-faint transition-colors focus:border-berry focus:outline-none focus:ring-4 focus:ring-berry/10";
export const buttonPrimary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-berry-deep px-4 text-[13px] font-medium text-white transition-colors hover:bg-ink disabled:opacity-60";
export const buttonSecondary =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-[13px] text-ink transition-colors hover:border-ink disabled:opacity-60";

export function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-ink-soft">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

export function FormMessage({ state }: { state: { error?: string; ok?: string } }) {
  if (state.error) return <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">{state.error}</p>;
  if (state.ok) return <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-[13px] text-success">{state.ok}</p>;
  return null;
}
