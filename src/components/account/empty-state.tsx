import Link from "next/link";

/** Quiet empty state used across the account pages. */
export function EmptyState({ title, text, href, cta }: { title: string; text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line px-6 py-14 text-center">
      <p className="text-[15px] font-medium text-ink">{title}</p>
      <p className="max-w-[320px] text-[13px] text-muted">{text}</p>
      <Link href={href} className="mt-3 inline-flex h-10 items-center rounded-lg border border-line bg-white px-5 text-[13px] font-medium text-ink transition-colors hover:border-ink/40">
        {cta}
      </Link>
    </div>
  );
}
