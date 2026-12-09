"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { useCatalog } from "./catalog-provider";
import { activeCount, applyFilters, emptyFilters, facets, filtersToQuery, ON_SALE, selectedValues, sortOptions, toggleValue, type FacetGroup, type FacetKey, type ShopFilters, type SortKey } from "@/lib/search";


function FacetList({ groups, filters, onToggle }: { groups: FacetGroup[]; filters: ShopFilters; onToggle: (k: FacetKey, v: string) => void }) {
  return (
    <div className="flex flex-col divide-y divide-line-soft">
      {groups.map((g) => (
        <fieldset key={g.key} className="py-4 first:pt-0">
          {/* Floated so the legend sits in normal flow instead of on the fieldset border. */}
          <legend className="float-left mb-2 w-full font-display text-sm font-medium tracking-[0.1em] text-wine">{g.label.toUpperCase()}</legend>
          <div className="clear-both flex flex-col gap-1">
            {g.options.map((o) => {
              const on = selectedValues(filters, g.key).includes(o.value);
              const disabled = !on && o.count === 0;
              return (
                <label
                  key={o.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-[14px] transition-colors ${disabled ? "cursor-default opacity-40" : "hover:bg-blush-soft"}`}
                >
                  <input type="checkbox" checked={on} disabled={disabled} onChange={() => onToggle(g.key, o.value)} className="peer sr-only" />
                  <span
                    aria-hidden
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-berry/40 ${on ? "border-berry bg-berry text-white" : "border-line bg-white"}`}
                  >
                    {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="flex-1 text-ink">{o.label}</span>
                  <span className="text-xs tabular-nums text-muted">{o.count}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export function ShopBrowser({ initial }: { initial: ShopFilters }) {
  const [filters, setFilters] = useState<ShopFilters>(initial);
  const [sheetOpen, setSheetOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const { products, goals, goalLabel } = useCatalog();
  const results = useMemo(() => applyFilters(products, filters), [products, filters]);
  const groups = useMemo(() => facets(products, filters), [products, filters]);
  const nActive = activeCount(filters);

  // Keep the URL in step so filtered views can be shared and survive a reload.
  useEffect(() => {
    const t = setTimeout(() => window.history.replaceState(null, "", `/shop${filtersToQuery(filters)}`), 250);
    return () => clearTimeout(t);
  }, [filters]);

  // Lock page scroll while the phone filter sheet is open.
  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheetOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen]);

  const toggle = (k: FacetKey, v: string) => setFilters((f) => toggleValue(f, k, v));
  const clearAll = () => setFilters((f) => ({ ...emptyFilters, sort: f.sort }));

  const singleGoal = filters.goal.length === 1 ? goals.find((g) => g.id === filters.goal[0]) : null;
  const chips = [
    ...(filters.q.trim() ? [{ key: "q", label: `“${filters.q.trim()}”`, remove: () => setFilters((f) => ({ ...f, q: "" })) }] : []),
    ...(["goal", "format", "flavour", "diet"] as const).flatMap((k) =>
      (filters[k] as string[]).map((v) => ({ key: `${k}-${v}`, label: k === "goal" ? goalLabel(v) : v, remove: () => toggle(k, v) })),
    ),
    ...(filters.sale ? [{ key: "sale", label: ON_SALE, remove: () => toggle("offer", ON_SALE) }] : []),
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <span className="font-display text-xs font-bold tracking-[0.14em] text-berry md:text-[14px]">BIOME DAILY COLLECTION</span>
        <h1 className="font-serif text-[30px] font-medium leading-[1.05] tracking-[-0.01em] text-ink md:text-[48px]">{filters.sale && !singleGoal ? "Sale" : singleGoal ? singleGoal.label : "Shop all"}</h1>
        <p className="font-display text-ink-soft md:text-lg">{filters.sale && !singleGoal ? "Limited-time offers on BioMe favourites." : singleGoal ? singleGoal.blurb : "Find the right support for every you."}</p>
      </div>

      {/* Search + sort bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative min-w-0 flex-1 basis-full sm:basis-auto">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-wine" aria-hidden />
          <input
            ref={searchRef}
            type="search"
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            placeholder="Search products, ingredients or goals"
            aria-label="Search products"
            className="h-13 w-full rounded-pill border border-wine/20 bg-white pl-12 pr-12 text-[14px] outline-none placeholder:text-faint focus:border-berry [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.q && (
            <button
              type="button"
              onClick={() => {
                setFilters((f) => ({ ...f, q: "" }));
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-blush hover:text-wine"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </form>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="press flex h-13 flex-1 items-center justify-center gap-2 rounded-pill border border-wine/15 bg-sun px-5 font-display text-sm font-medium tracking-[0.06em] text-wine sm:flex-none lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          FILTERS{nActive > 0 && ` (${nActive})`}
        </button>
        <label className="relative flex-1 sm:flex-none">
          <span className="sr-only">Sort by</span>
          <select
            value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value as SortKey }))}
            className="h-13 w-full cursor-pointer appearance-none rounded-pill border border-wine/20 bg-white pl-4 pr-9 sm:pl-5 sm:pr-11 font-display text-sm font-bold text-wine outline-none focus:border-berry sm:w-[220px]"
          >
            {sortOptions.map((o) => (
              <option key={o.id} value={o.id}>
                Sort: {o.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-wine sm:right-4" aria-hidden />
        </label>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-8">
        {/* Desktop filters */}
        <aside className="hidden lg:block">
          <div className="sticky top-32 rounded-[24px] border border-line bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-lg font-medium text-ink">Filters</span>
              {nActive > 0 && (
                <button type="button" onClick={clearAll} className="text-sm font-semibold text-berry hover:underline">
                  Clear all
                </button>
              )}
            </div>
            <FacetList groups={groups} filters={filters} onToggle={toggle} />
          </div>
        </aside>

        <section aria-label="Products" className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            <span className="mr-1 text-sm text-muted">
              <b className="text-ink">{results.length}</b> {results.length === 1 ? "product" : "products"}
            </span>
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={c.remove}
                aria-label={`Remove ${c.label}`}
                className="press inline-flex h-8 items-center gap-1.5 rounded-pill bg-blush px-3 text-[12px] font-semibold text-wine hover:bg-tint-berry"
              >
                {c.label}
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ))}
            {chips.length > 1 && (
              <button type="button" onClick={() => setFilters((f) => ({ ...emptyFilters, sort: f.sort }))} className="text-[12px] font-semibold text-berry hover:underline">
                Clear all
              </button>
            )}
          </div>

          {results.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3">
              {results.map((p, i) => (
                <ProductCard key={p.slug} product={p} priority={i < 3} className="rounded-[24px] border border-wine/10" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-line bg-white px-6 py-16 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-berry">
                <Search className="h-7 w-7" aria-hidden />
              </span>
              <h2 className="font-serif text-2xl font-medium text-ink">No products match</h2>
              <p className="max-w-[380px] text-muted">Try a different word, or remove a filter. You can search by product, ingredient (like biotin or zinc) or goal.</p>
              <button
                type="button"
                onClick={() => setFilters(emptyFilters)}
                className="press mt-2 h-12 rounded-pill border border-wine/15 bg-sun px-6 font-display text-sm font-medium tracking-[0.06em] text-wine"
              >
                SHOW ALL PRODUCTS
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Phone and tablet filter sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" onClick={() => setSheetOpen(false)} className="absolute inset-0 bg-wine-deep/45" />
          <div className="animate-pop-in absolute inset-x-0 bottom-0 flex max-h-[85svh] flex-col rounded-t-[28px] bg-white">
            <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
              <span className="font-display text-xl font-medium text-ink">Filters</span>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close filters" className="flex h-10 w-10 items-center justify-center rounded-full bg-blush text-wine">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              <FacetList groups={groups} filters={filters} onToggle={toggle} />
            </div>
            <div className="flex gap-3 border-t border-line-soft p-4">
              <button
                type="button"
                onClick={clearAll}
                disabled={nActive === 0}
                className="press h-13 flex-1 rounded-pill border border-line font-display text-sm font-medium tracking-[0.06em] text-wine disabled:opacity-40"
              >
                CLEAR
              </button>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="press h-13 flex-[2] rounded-pill border border-wine/15 bg-berry font-display text-sm font-medium tracking-[0.06em] text-white"
              >
                SHOW {results.length} {results.length === 1 ? "PRODUCT" : "PRODUCTS"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
