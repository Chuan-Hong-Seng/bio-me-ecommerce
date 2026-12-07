import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Page numbers to show: always the first and last, the current one and its neighbours. */
function pageList(page: number, pageCount: number): (number | "gap")[] {
  const keep = new Set([1, pageCount, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pageCount));
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

const cell = "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] transition-colors";

/**
 * Footer for a table: "Showing 1–10 of 34" and page links.
 * Pass `link` to make pages URLs (server pages), or `onPage` for client-side paging.
 */
export function Pagination({
  page,
  pageCount,
  total,
  perPage,
  link,
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  perPage: number;
  link?: (page: number) => string;
  onPage?: (page: number) => void;
}) {
  if (total === 0) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  const item = (p: number, label: React.ReactNode, aria: string, disabled = false, current = false) => {
    const cls = `${cell} ${current ? "bg-berry-deep font-medium text-white" : "text-ink-soft hover:bg-blush"} ${disabled ? "pointer-events-none opacity-35" : ""}`;
    if (disabled || current) {
      return (
        <span key={aria} aria-label={aria} aria-current={current ? "page" : undefined} aria-disabled={disabled || undefined} className={cls}>
          {label}
        </span>
      );
    }
    return link ? (
      <Link key={aria} href={link(p)} aria-label={aria} scroll={false} className={cls}>
        {label}
      </Link>
    ) : (
      <button key={aria} type="button" onClick={() => onPage?.(p)} aria-label={aria} className={cls}>
        {label}
      </button>
    );
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-5 py-3 md:px-6">
      <p className="text-xs text-muted">
        Showing <span className="font-medium text-ink">{from}</span>–<span className="font-medium text-ink">{to}</span> of{" "}
        <span className="font-medium text-ink">{total}</span>
      </p>
      {pageCount > 1 && (
        <nav aria-label="Pages" className="flex items-center gap-1">
          {item(page - 1, <ChevronLeft className="h-4 w-4" aria-hidden />, "Previous page", page === 1)}
          {pageList(page, pageCount).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-faint">
                …
              </span>
            ) : (
              item(p, p, `Page ${p}`, false, p === page)
            ),
          )}
          {item(page + 1, <ChevronRight className="h-4 w-4" aria-hidden />, "Next page", page === pageCount)}
        </nav>
      )}
    </div>
  );
}
