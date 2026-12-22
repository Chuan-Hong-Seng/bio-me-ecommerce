"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Pencil, Plus, Search, SearchX, Sparkles, Trash2, TrendingUp, X } from "lucide-react";
import type { FormState } from "@/app/admin/(portal)/catalog-actions";
import { addKeyword, deleteKeyword, deleteSearchTerm, moveKeyword, renameKeyword, setKeywordActive } from "@/app/admin/(portal)/search-keyword-actions";
import type { SearchKeyword, SearchTermStat } from "@/lib/search-data";
import { Card, FormMessage, PageHeader, ago, buttonPrimary, input, row, rowNumber, table, tableWrap, tbody, td, tdNo, th, thNo, thead } from "./admin-ui";
import { ConfirmDialog } from "./confirm-dialog";
import { Pagination } from "./pagination";
import { SearchBox, toolbarRow } from "./table-toolbar";
import { Tooltip } from "./tooltip";

const perPage = 10;
const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-ink hover:text-ink disabled:pointer-events-none disabled:opacity-35";

/* ---------- Popular keywords ---------- */

function AddKeywordForm() {
  const [value, setValue] = useState("");
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await addKeyword(prev, data);
    if (result.ok) setValue("");
    return result;
  }, {});
  return (
    <form action={action} className="flex flex-col gap-2 border-b border-line-soft px-5 py-4 md:px-6">
      <div className="flex gap-2">
        <input name="keyword" value={value} onChange={(e) => setValue(e.target.value)} maxLength={40} placeholder="Add a keyword, e.g. Hair growth" aria-label="New keyword" className={input} />
        <button type="submit" disabled={pending || value.trim().length < 2} className={`${buttonPrimary} shrink-0`}>
          <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {state.error && <FormMessage state={{ error: state.error }} />}
    </form>
  );
}

function KeywordRow({ k, index, count }: { k: SearchKeyword; index: number; count: number }) {
  const [editing, setEditing] = useState(false);
  const [renameState, rename, renaming] = useActionState<FormState, FormData>(async (prev, data) => {
    const result = await renameKeyword(prev, data);
    if (result.ok) setEditing(false);
    return result;
  }, {});
  const [, move, moving] = useActionState<FormState, FormData>(moveKeyword, {});
  const [, toggle, toggling] = useActionState<FormState, FormData>(setKeywordActive, {});
  const [deleteState, remove, deleting] = useActionState<FormState, FormData>(deleteKeyword, {});
  const busy = moving || toggling || deleting;
  const error = (editing && renameState.error) || deleteState.error;

  return (
    <li className={`flex flex-col gap-2 px-5 py-3 md:px-6 ${busy ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line text-[11px] font-medium text-ink-soft tabular-nums">{index + 1}</span>

        {editing ? (
          <form action={rename} className="flex min-w-0 flex-1 items-center gap-1.5">
            <input type="hidden" name="id" value={k.id} />
            <input name="keyword" defaultValue={k.keyword} maxLength={40} required autoFocus aria-label="Keyword" className={`${input} h-8`} />
            <button type="submit" disabled={renaming} aria-label="Save" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-berry-deep text-white hover:bg-ink">
              <Check className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
            <button type="button" onClick={() => setEditing(false)} aria-label="Cancel" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-blush hover:text-ink">
              <X className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
          </form>
        ) : (
          <>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span className={`truncate text-[13px] font-medium ${k.active ? "text-ink" : "text-faint line-through"}`}>{k.keyword}</span>
              {!k.active && <span className="shrink-0 rounded-full bg-blush-soft px-2 py-0.5 text-[10px] font-medium text-muted">Hidden</span>}
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <form action={move} className="contents">
                <input type="hidden" name="id" value={k.id} />
                <Tooltip label="Move up" side="top">
                  <button type="submit" name="dir" value="up" disabled={index === 0 || busy} aria-label={`Move ${k.keyword} up`} className={iconButton}>
                    <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                  </button>
                </Tooltip>
                <Tooltip label="Move down" side="top">
                  <button type="submit" name="dir" value="down" disabled={index === count - 1 || busy} aria-label={`Move ${k.keyword} down`} className={iconButton}>
                    <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                  </button>
                </Tooltip>
              </form>
              <form action={toggle} className="contents">
                <input type="hidden" name="id" value={k.id} />
                <input type="hidden" name="active" value={String(!k.active)} />
                <Tooltip label={k.active ? "Hide from store" : "Show in store"} side="top">
                  <button type="submit" disabled={busy} aria-label={k.active ? `Hide ${k.keyword}` : `Show ${k.keyword}`} className={iconButton}>
                    {k.active ? <Eye className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden /> : <EyeOff className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />}
                  </button>
                </Tooltip>
              </form>
              <Tooltip label="Rename" side="top">
                <button type="button" onClick={() => setEditing(true)} aria-label={`Rename ${k.keyword}`} className={iconButton}>
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                </button>
              </Tooltip>
              <form id={`del-kw-${k.id}`} action={remove}>
                <input type="hidden" name="id" value={k.id} />
              </form>
              <ConfirmDialog
                title={`Remove “${k.keyword}”?`}
                message="It will no longer show under the store search bar."
                confirmLabel="Remove keyword"
                formId={`del-kw-${k.id}`}
                trigger={(open) => (
                  <Tooltip label="Remove" side="top">
                    <button type="button" onClick={open} disabled={busy} aria-label={`Remove ${k.keyword}`} className={`${iconButton} hover:border-danger/40 hover:bg-danger-soft hover:text-danger`}>
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                    </button>
                  </Tooltip>
                )}
              />
            </span>
          </>
        )}
      </div>
      {error && <FormMessage state={{ error }} />}
    </li>
  );
}

function KeywordsCard({ keywords }: { keywords: SearchKeyword[] }) {
  const shown = keywords.filter((k) => k.active);
  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4 md:px-6">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-medium text-ink">
            Popular searches
            <span className="rounded-full bg-blush-soft px-2 py-0.5 text-[11px] font-medium text-ink-soft tabular-nums">{keywords.length}</span>
          </h2>
          <p className="mt-0.5 text-xs text-muted">Shown under the store search bar, in this order.</p>
        </div>
      </div>
      <AddKeywordForm />
      {keywords.length === 0 ? (
        <p className="px-5 py-10 text-center text-[13px] text-muted">No keywords yet. Add one above, or pick from what shoppers search.</p>
      ) : (
        <ul className="divide-y divide-line-soft">
          {keywords.map((k, i) => (
            <KeywordRow key={k.id} k={k} index={i} count={keywords.length} />
          ))}
        </ul>
      )}
      {/* Live preview of the store chips */}
      <div className="border-t border-line-soft bg-[#fafaf6] px-5 py-4 md:px-6">
        <p className="mb-2.5 text-[11px] font-medium tracking-[0.06em] text-muted uppercase">Store preview</p>
        {shown.length ? (
          <div className="flex flex-wrap gap-1.5">
            {shown.map((k) => (
              <span key={k.id} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs text-ink-soft">
                <Search className="h-3 w-3 text-faint" aria-hidden />
                {k.keyword}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-faint">Nothing shown. Popular searches are hidden in the store.</p>
        )}
      </div>
    </Card>
  );
}

/* ---------- What shoppers search ---------- */

function TermRow({ t, max, isPopular, now, n }: { t: SearchTermStat; max: number; isPopular: boolean; now: number; n: number }) {
  const [addState, add, adding] = useActionState<FormState, FormData>(addKeyword, {});
  const [, remove, removing] = useActionState<FormState, FormData>(deleteSearchTerm, {});
  const share = max ? Math.max(4, Math.round((t.searches / max) * 100)) : 0;
  const noResults = t.lastResults === 0;

  return (
    <>
      <tr className={`${row} ${removing ? "opacity-50" : ""}`}>
        <td className={tdNo}>{n}</td>
        <td className={td}>
          <span className="font-medium">{t.term}</span>
        </td>
        <td className={td}>
          <span className="flex items-center gap-3">
            <span className="w-8 text-right font-medium tabular-nums">{t.searches}</span>
            <span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-blush-soft">
              <span className="block h-full rounded-full bg-[#7fbf9a]" style={{ width: `${share}%` }} />
            </span>
          </span>
        </td>
        <td className={td}>
          {noResults ? (
            <span className="inline-flex items-center whitespace-nowrap gap-1.5 rounded-full bg-sun/40 px-2.5 py-1 text-[11px] font-medium text-ink">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#c98a12]" />
              No results
            </span>
          ) : (
            <span className="text-ink-soft tabular-nums">
              {t.lastResults} product{t.lastResults === 1 ? "" : "s"}
            </span>
          )}
        </td>
        <td className={`${td} text-muted`}>{ago(t.lastSearchedAt, now)}</td>
        <td className={`${td} text-right`}>
          <span className="inline-flex items-center gap-1.5">
            {isPopular ? (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-success-soft px-2.5 text-xs font-medium text-success">
                <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                Popular
              </span>
            ) : (
              <form action={add}>
                <input type="hidden" name="keyword" value={t.term} />
                <button
                  type="submit"
                  disabled={adding}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-blush-soft disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                  {adding ? "Adding…" : "Add to popular"}
                </button>
              </form>
            )}
            <form action={remove}>
              <input type="hidden" name="term" value={t.term} />
              <Tooltip label="Remove from list" side="left">
                <button type="submit" disabled={removing} aria-label={`Remove ${t.term}`} className={`${iconButton} hover:border-danger/40 hover:bg-danger-soft hover:text-danger`}>
                  <X className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                </button>
              </Tooltip>
            </form>
          </span>
        </td>
      </tr>
      {addState.error && (
        <tr>
          <td colSpan={6} className="px-4 pb-3">
            <FormMessage state={{ error: addState.error }} />
          </td>
        </tr>
      )}
    </>
  );
}

function TermsCard({ terms, popular, now }: { terms: SearchTermStat[]; popular: Set<string>; now: number }) {
  const [q, setQ] = useState("");
  const [view, setView] = useState<"all" | "none">("all");
  const [page, setPage] = useState(1);

  const needle = q.trim().toLowerCase();
  const matching = terms.filter((t) => (!needle || t.term.includes(needle)) && (view === "all" || t.lastResults === 0));
  const pageCount = Math.max(1, Math.ceil(matching.length / perPage));
  const current = Math.min(page, pageCount);
  const shown = matching.slice((current - 1) * perPage, current * perPage);
  const max = Math.max(0, ...terms.map((t) => t.searches));
  const noneCount = terms.filter((t) => t.lastResults === 0).length;

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line-soft px-5 py-4 md:px-6">
        <h2 className="flex items-center gap-2 text-[15px] font-medium text-ink">
          What shoppers search
          <span className="rounded-full bg-blush-soft px-2 py-0.5 text-[11px] font-medium text-ink-soft tabular-nums">{terms.length}</span>
        </h2>
        <p className="mt-0.5 text-xs text-muted">Most searched first. Add good ones to popular searches; “No results” shows what we may be missing.</p>
      </div>
      {terms.length > 0 && (
        <div className={toolbarRow}>
          <SearchBox
            placeholder="Find a search term"
            aria-label="Find a search term"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          <div role="group" aria-label="Show" className="flex rounded-lg border border-line bg-white p-0.5 text-[12px]">
            {(
              [
                ["all", "All"],
                ["none", `No results (${noneCount})`],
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
        </div>
      )}
      {terms.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13px] text-muted">No searches yet. They appear here as shoppers use the store search.</p>
      ) : shown.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13px] text-muted">No searches match.</p>
      ) : (
        <div className={tableWrap}>
          <table className={`${table} min-w-[640px]`}>
            <thead className={thead}>
              <tr>
                <th className={thNo}>No.</th>
                <th className={th}>Search term</th>
                <th className={th}>Searches</th>
                <th className={th}>Results</th>
                <th className={th}>Last searched</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className={tbody}>
              {shown.map((t, i) => (
                <TermRow key={t.term} t={t} max={max} isPopular={popular.has(t.term)} now={now} n={rowNumber(current, perPage, i)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={current} pageCount={pageCount} total={matching.length} perPage={perPage} onPage={setPage} />
    </Card>
  );
}

function Stat({ label, value, note, icon: Icon, warn = false }: { label: string; value: number; note: string; icon: React.ElementType; warn?: boolean }) {
  return (
    <Card className="flex items-center gap-4 p-4 md:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${warn ? "bg-sun/50 text-[#8a5a00]" : "bg-blush text-berry"}`}>
        <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block text-2xl leading-tight font-medium tracking-[-0.02em] text-ink tabular-nums">{value}</span>
        <span className="block truncate text-[11px] text-muted">{note}</span>
      </span>
    </Card>
  );
}

export function SearchManager({
  keywords,
  terms,
  total,
  zero,
  now,
}: {
  keywords: SearchKeyword[];
  terms: SearchTermStat[];
  total: number;
  zero: number;
  now: number;
}) {
  const popular = new Set(keywords.map((k) => k.keyword.toLowerCase()));
  return (
    <>
      <PageHeader title="Search" text="Pick the popular searches shoppers see, and learn what they look for." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Popular searches" value={keywords.filter((k) => k.active).length} note="Shown in the store search bar" icon={Sparkles} />
        <Stat label="Searches counted" value={total} note={`${terms.length} different terms`} icon={TrendingUp} />
        <Stat label="Searches with no results" value={zero} note={zero ? "Check the “No results” list" : "Every search found products"} icon={SearchX} warn={zero > 0} />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <KeywordsCard keywords={keywords} />
        <TermsCard terms={terms} popular={popular} now={now} />
      </div>
    </>
  );
}
