"use client";

import { useRef, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

export type FilterOption = { value: string; label: string };
export type Filter = { name: string; label: string; options: FilterOption[] };

const control =
  "h-9 rounded-lg border border-line bg-white text-[13px] text-ink transition-colors focus:border-berry focus:outline-none focus:ring-4 focus:ring-berry/10";

/** Search input with an icon and an optional busy spinner. */
export function SearchBox({
  busy,
  inputRef,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { busy?: boolean; inputRef?: React.Ref<HTMLInputElement> }) {
  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
      <input ref={inputRef} type="search" className={`${control} w-full pr-8 pl-9 placeholder:text-faint`} {...props} />
      {busy && <Loader2 className="absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 animate-spin text-faint" aria-hidden />}
    </div>
  );
}

/** Labelled select; the first option is the "any" choice. */
export function FilterSelect({ filter, value, onChange }: { filter: Filter; value: string; onChange: (value: string) => void }) {
  return (
    <select
      aria-label={filter.label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${control} max-w-[180px] pr-8 pl-3 ${value ? "border-berry/40 bg-blush-soft" : ""}`}
    >
      {filter.options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function ClearButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] text-muted hover:bg-blush hover:text-ink">
      <X className="h-3.5 w-3.5" aria-hidden />
      Clear
    </button>
  );
}

export const toolbarRow = "flex flex-wrap items-center gap-2 border-b border-line-soft px-5 py-3 md:px-6";

/**
 * Search and filters kept in the page URL (?q=…&status=…), so a filtered list can be
 * bookmarked or shared. Any change goes back to page 1.
 */
export function UrlTableToolbar({ placeholder, filters, sort }: { placeholder: string; filters: Filter[]; sort?: Filter }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = useRef<HTMLInputElement>(null);

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    next.delete("saved");
    const qs = next.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const onSearch = (value: string, now = false) => {
    clearTimeout(timer.current);
    if (now) update({ q: value.trim() });
    else timer.current = setTimeout(() => update({ q: value.trim() }), 300);
  };

  const active = filters.some((f) => params.get(f.name)) || Boolean(params.get("q"));
  const clear = () => {
    clearTimeout(timer.current);
    if (search.current) search.current.value = "";
    update(Object.fromEntries([...filters.map((f) => [f.name, ""]), ["q", ""]]));
  };

  return (
    <div className={toolbarRow}>
      <SearchBox
        inputRef={search}
        busy={pending}
        placeholder={placeholder}
        aria-label="Search"
        defaultValue={params.get("q") ?? ""}
        onChange={(e) => onSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSearch(e.currentTarget.value, true);
        }}
      />
      {filters.map((f) => (
        <FilterSelect key={f.name} filter={f} value={params.get(f.name) ?? ""} onChange={(v) => update({ [f.name]: v })} />
      ))}
      {active && <ClearButton onClick={clear} />}
      {sort && (
        <span className="ml-auto">
          <FilterSelect filter={sort} value={params.get(sort.name) ?? ""} onChange={(v) => update({ [sort.name]: v })} />
        </span>
      )}
    </div>
  );
}
