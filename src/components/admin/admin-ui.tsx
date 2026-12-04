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
