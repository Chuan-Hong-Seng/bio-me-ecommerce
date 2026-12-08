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

const button =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border text-[13px] font-medium transition-colors disabled:cursor-not-allowed";
const idle = "border-line bg-white text-ink hover:border-ink hover:bg-blush-soft disabled:border-line disabled:bg-white disabled:text-faint";
const current = "border-berry-deep bg-berry-deep text-white disabled:cursor-default";

/**
 * Footer for a table: "Showing 1–10 of 34" and page buttons.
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

  const item = (p: number, label: React.ReactNode, aria: string, opts: { disabled?: boolean; isCurrent?: boolean; wide?: boolean } = {}) => {
    const cls = `${button} ${opts.isCurrent ? current : idle} ${opts.wide ? "px-3" : "px-2"}`;
    if (opts.disabled || opts.isCurrent || !link) {
      return (
        <button
          key={aria}
          type="button"
          disabled={opts.disabled || opts.isCurrent}
          onClick={onPage ? () => onPage(p) : undefined}
          aria-label={aria}
          aria-current={opts.isCurrent ? "page" : undefined}
          className={cls}
        >
          {label}
        </button>
      );
    }
    return (
      <Link key={aria} href={link(p)} aria-label={aria} scroll={false} className={cls}>
        {label}
      </Link>
    );
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-5 py-3 md:px-6">
      <p className="text-xs text-muted">
        Showing <span className="font-medium text-ink">{from}</span>–<span className="font-medium text-ink">{to}</span> of{" "}
        <span className="font-medium text-ink">{total}</span>
      </p>
      <nav aria-label="Pages" className="flex items-center gap-1.5">
        {item(
          page - 1,
          <>
            <ChevronLeft className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Previous</span>
          </>,
          "Previous page",
          { disabled: page === 1, wide: true },
        )}
        {pageList(page, pageCount).map((p, i) =>
          p === "gap" ? (
            <span key={`gap-${i}`} className="px-1 text-xs text-faint">
              …
            </span>
          ) : (
            item(p, p, `Page ${p}`, { isCurrent: p === page })
          ),
        )}
        {item(
          page + 1,
          <>
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </>,
          "Next page",
          { disabled: page === pageCount, wide: true },
        )}
      </nav>
    </div>
  );
}
