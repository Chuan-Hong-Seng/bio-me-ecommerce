import Image from "next/image";
import { Mail, ShieldCheck, UserRound } from "lucide-react";
import { GoogleLogo } from "@/components/google-logo";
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

const statusStyle: Record<OrderStatus, { cls: string; dot: string }> = {
  pending: { cls: "bg-sun/60 text-ink", dot: "bg-[#c98a12]" },
  confirmed: { cls: "bg-mint text-berry-deep", dot: "bg-mint-deep" },
  shipped: { cls: "bg-tint-sky text-navy", dot: "bg-navy" },
  delivered: { cls: "bg-success-soft text-success", dot: "bg-success" },
  cancelled: { cls: "bg-danger-soft text-danger", dot: "bg-danger" },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const s = statusStyle[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${s.cls}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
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
  return <div className={`min-w-0 rounded-2xl border border-line/70 bg-white shadow-[0_1px_2px_rgb(28_28_26/0.04)] ${className}`}>{children}</div>;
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

/** Shared table styling for every admin list. */
export const tableWrap = "overflow-x-auto";
export const table = "w-full border-collapse text-left";
export const thead = "border-b border-line bg-[#f3f4ee]";
export const th =
  "px-4 py-3.5 text-left text-[12px] font-medium tracking-[0.01em] whitespace-nowrap text-ink-soft first:pl-5 last:pr-5 md:px-5 md:first:pl-6 md:last:pr-6";
export const td =
  "px-4 py-4 align-middle text-[13px] leading-snug text-ink first:pl-5 last:pr-5 md:px-5 md:first:pl-6 md:last:pr-6";
export const tbody = "divide-y divide-line-soft";
export const row = "transition-colors odd:bg-white even:bg-[#f8f8f3] hover:bg-mint/45";
export const num = "tabular-nums";
export const thNo = `${th} w-12 text-right`;
export const tdNo = `${td} w-12 text-right tabular-nums text-muted`;

/** Row number for a paginated list: page 2 of 10 starts at 11. */
export const rowNumber = (page: number, perPage: number, index: number) => (Math.max(page, 1) - 1) * perPage + index + 1;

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

const avatarSizes = { sm: "h-9 w-9 text-xs", lg: "h-16 w-16 text-xl" };

/** Soft background/text pairs for letter avatars; picked from the name so each person keeps a colour. */
const avatarColours = [
  "bg-[#e3efe7] text-[#2f5c45]",
  "bg-[#f6e6ec] text-[#8a2f4f]",
  "bg-[#e5ecf7] text-[#2f4f8a]",
  "bg-[#f7eedf] text-[#87561c]",
  "bg-[#ece6f6] text-[#56408a]",
  "bg-[#e2f0f1] text-[#2b6468]",
];
export const tintFor = (key: string) => avatarColours[[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % avatarColours.length];

/** Profile photo, or the initials of the name on a soft circle. */
export function UserAvatar({ name, email, image, size = "sm" }: { name: string; email: string; image: string | null; size?: keyof typeof avatarSizes }) {
  const px = size === "lg" ? 64 : 36;
  if (image) return <Image src={image} alt="" width={px} height={px} className={`${avatarSizes[size]} shrink-0 rounded-full object-cover ring-2 ring-white`} />;
  const initials = (name || email)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
  return <span className={`${avatarSizes[size]} ${tintFor(email)} flex shrink-0 items-center justify-center rounded-full font-medium ring-2 ring-white`}>{initials}</span>;
}

export function RoleBadge({ role }: { role: "admin" | "customer" }) {
  return role === "admin" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-berry-deep px-2.5 py-1 text-[11px] font-medium text-white">
      <ShieldCheck className="h-3 w-3" strokeWidth={2} aria-hidden />
      Admin
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-blush-soft px-2.5 py-1 text-[11px] font-medium text-ink-soft ring-1 ring-line ring-inset">
      <UserRound className="h-3 w-3" strokeWidth={2} aria-hidden />
      Customer
    </span>
  );
}

/** How the person signed up: Google (with Google's logo) or email and password. */
export function SignupBadge({ google }: { google: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white py-1 pr-2.5 pl-1.5 text-xs text-ink">
      {google ? (
        <GoogleLogo className="h-3.5 w-3.5" />
      ) : (
        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-ink-soft text-white">
          <Mail className="h-2 w-2" strokeWidth={2.5} aria-hidden />
        </span>
      )}
      {google ? "Google" : "Email"}
    </span>
  );
}

/** "today", "3 days ago", "2 months ago" relative to `now`. */
export function ago(iso: string, now: number) {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return months === 1 ? "1 month ago" : `${months} months ago`;
  const years = Math.floor(days / 365);
  return years <= 1 ? "1 year ago" : `${years} years ago`;
}

const paymentStyle = {
  paid: { label: "Paid", cls: "bg-success-soft text-success", dot: "bg-success" },
  unpaid: { label: "Unpaid", cls: "bg-sun/50 text-ink", dot: "bg-[#c98a12]" },
  refunded: { label: "Refunded", cls: "bg-blush text-ink-soft", dot: "bg-faint" },
} as const;

export function PaymentBadge({ status }: { status: keyof typeof paymentStyle }) {
  const s = paymentStyle[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${s.cls}`}>
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
