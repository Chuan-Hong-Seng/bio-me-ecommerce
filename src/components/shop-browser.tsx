"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Leaf, Minus, Plus, Search, ShieldCheck, SlidersHorizontal, Truck, X } from "lucide-react";
import { formatPrice } from "@/lib/store-config";
import { BrandEyebrow, BrandMark } from "./brand-mark";
import { ProductCard } from "@/components/product-card";
import { SortMenu } from "./sort-menu";
import { useCatalog } from "./catalog-provider";
import { deliveryLine } from "@/lib/delivery-rules";
import { logSearch } from "@/app/search-actions";
import { activeCount, applyFilters, emptyFilters, facets, ON_SALE, selectedValues, shopPath, sortOptions, toggleValue, type FacetGroup, type FacetKey, type ShopFilters, type SortKey } from "@/lib/search";


/** Lists longer than this collapse behind "Show more". */
const VISIBLE_OPTIONS = 5;

function FacetGroupView({ group: g, filters, onToggle }: { group: FacetGroup; filters: ShopFilters; onToggle: (k: FacetKey, v: string) => void }) {
  const [showAll, setShowAll] = useState(false);
  const selected = selectedValues(filters, g.key);
  // Selected options always stay visible, even when the list is collapsed.
  const options = showAll ? g.options : g.options.filter((o, i) => i < VISIBLE_OPTIONS || selected.includes(o.value));
  const hidden = g.options.length - options.length;

  return (
    <details open className="group/facet border-b border-line-soft py-4 last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="text-[12px] font-semibold tracking-[0.12em] text-ink uppercase">
          {g.label}
          {selected.length > 0 && <span className="ml-1.5 font-normal tracking-normal text-muted normal-case">({selected.length})</span>}
        </span>
        <Plus className="h-4 w-4 text-ink-soft group-open/facet:hidden" strokeWidth={1.75} aria-hidden />
        <Minus className="hidden h-4 w-4 text-ink-soft group-open/facet:block" strokeWidth={1.75} aria-hidden />
      </summary>

      <ul className="mt-3 flex flex-col gap-0.5">
        {options.map((o) => {
          const on = selected.includes(o.value);
          const disabled = !on && o.count === 0;
          return (
            <li key={o.value}>
              <label className={`group/opt flex items-center gap-3 rounded-md py-1.5 text-[14px] ${disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"}`}>
                <input type="checkbox" checked={on} disabled={disabled} onChange={() => onToggle(g.key, o.value)} className="peer sr-only" />
                <span
                  aria-hidden
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-berry/40 peer-focus-visible:ring-offset-1 ${
                    on ? "border-ink bg-ink text-white" : "border-ink/30 bg-white group-hover/opt:border-ink/60"
                  }`}
                >
                  {on && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className={`flex-1 ${on ? "font-medium text-ink" : "text-ink-soft group-hover/opt:text-ink"}`}>{g.key === "offer" ? "On sale" : o.label}</span>
                <span className="text-xs text-faint tabular-nums">{o.count}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {(hidden > 0 || showAll) && g.options.length > VISIBLE_OPTIONS && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-1.5 text-[13px] font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
          {showAll ? "Show less" : `Show ${hidden} more`}
        </button>
      )}
    </details>
  );
}

function FacetList({ groups, filters, onToggle }: { groups: FacetGroup[]; filters: ShopFilters; onToggle: (k: FacetKey, v: string) => void }) {
  return (
    <div className="flex flex-col">
      {groups.map((g) => (
        <FacetGroupView key={g.key} group={g} filters={filters} onToggle={onToggle} />
      ))}
    </div>
  );
}

export function ShopBrowser({ initial, headingTag: Heading = "h1" }: { initial: ShopFilters; headingTag?: "h1" | "p" }) {
  const [filters, setFilters] = useState<ShopFilters>(initial);
  const [sheetOpen, setSheetOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const { products, goals, goalLabel, popularSearches, delivery, today } = useCatalog();
  const results = useMemo(() => applyFilters(products, filters, today), [products, filters, today]);
  const groups = useMemo(() => facets(products, filters, today), [products, filters, today]);
  const nActive = activeCount(filters);

  // Keep the URL in step so filtered views can be shared and survive a reload.
  useEffect(() => {
    const t = setTimeout(() => window.history.replaceState(null, "", shopPath(filters)), 250);
    return () => clearTimeout(t);
  }, [filters]);

  // Count a search once the shopper stops typing (feeds Admin → Search).
  const lastLogged = useRef("");
  useEffect(() => {
    const term = filters.q.trim().toLowerCase();
    if (term.length < 2 || term === lastLogged.current) return;
    const t = setTimeout(() => {
      lastLogged.current = term;
      void logSearch(term);
    }, 1200);
    return () => clearTimeout(t);
  }, [filters.q]);

  // "/" jumps to the search box, like most stores.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
      {/* Header band: title, trust points and quick goal tabs */}
      <div className="relative overflow-hidden rounded-[24px] border border-wine/10 bg-tint-berry px-4 pt-5 pb-4 md:rounded-[32px] md:px-10 md:pt-10 md:pb-7">
        <BrandMark className="pointer-events-none absolute -top-10 -right-8 hidden w-[260px] text-wine/[0.05] md:block" />
        <div className="relative flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="flex flex-col gap-1.5 md:gap-2">
            <BrandEyebrow className="text-berry text-[11px] md:text-[13px]">BIOME DAILY COLLECTION</BrandEyebrow>
            <Heading className="font-serif text-[28px] font-medium leading-[1.02] tracking-[-0.02em] text-ink md:text-[52px]">
              {filters.sale && !singleGoal ? "Sale" : singleGoal ? singleGoal.label : "Shop all"}
            </Heading>
            <p className="font-display text-sm text-ink-soft md:text-lg">
              {filters.sale && !singleGoal ? "Limited-time offers on BioMe favourites." : singleGoal ? singleGoal.blurb : "Find the right support for every you."}
            </p>
          </div>
          <ul className="hidden flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink-soft md:flex">
            {[
              { icon: Leaf, text: "Vegan gummies (Marine Collagen Powder contains fish)" },
              { icon: Truck, text: deliveryLine(delivery, formatPrice) },
              { icon: ShieldCheck, text: "Secure checkout" },
            ].map((t) => (
              <li key={t.text} className="inline-flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-mint-deep">
                  <t.icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                </span>
                {t.text}
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Shop by goal" className="no-scrollbar relative -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 md:mt-6">
          {[{ id: "", label: "All products", count: products.length }, ...goals.map((g) => ({ id: g.id, label: g.label, count: products.filter((p) => p.goal === g.id).length }))].map((g) => {
            const active = g.id ? filters.goal.length === 1 && filters.goal[0] === g.id : filters.goal.length === 0;
            return (
              <button
                key={g.id || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setFilters((f) => ({ ...f, goal: g.id ? [g.id] : [] }))}
                className={`press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill border px-3.5 font-display text-[13px] font-medium md:h-10 md:gap-2 md:px-4 md:text-sm transition-colors ${
                  active ? "border-ink bg-ink text-white" : "border-wine/15 bg-white text-wine hover:border-wine/40"
                }`}
              >
                {g.label}
                <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${active ? "bg-white/20" : "bg-blush text-ink-soft"}`}>{g.count}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Search + sort bar */}
      <div className="flex items-center gap-2 md:gap-2.5">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative min-w-0 flex-1">
          <input
            ref={searchRef}
            type="search"
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            placeholder="Search products"
            aria-label="Search products"
            className="peer h-12 w-full rounded-pill border border-wine/15 bg-white pr-12 pl-11 text-[15px] md:h-13 md:pr-14 md:pl-12 text-ink transition-[border-color,box-shadow] outline-none placeholder:text-faint hover:border-wine/40 focus:border-ink focus:shadow-[0_0_0_4px_rgb(28_28_26/0.06)] [&::-webkit-search-cancel-button]:hidden"
          />
          {!filters.q && (
            <kbd className="pointer-events-none absolute top-1/2 right-4 hidden h-6 min-w-6 -translate-y-1/2 items-center justify-center rounded-md border border-line bg-blush-soft px-1.5 font-sans text-xs text-muted transition-opacity peer-focus:opacity-0 sm:flex">
              /
            </kbd>
          )}
          <Search className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] md:left-5 -translate-y-1/2 text-muted transition-colors peer-focus:text-ink" aria-hidden />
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
          aria-label={`Filters${nActive ? ` (${nActive} on)` : ""}`}
          className="press relative flex h-12 w-12 shrink-0 items-center justify-center gap-2 rounded-pill border border-wine/15 bg-sun font-display text-sm font-medium tracking-[0.06em] text-wine sm:w-auto sm:px-5 md:h-13 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">FILTERS{nActive > 0 && ` (${nActive})`}</span>
          {nActive > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-semibold tracking-normal text-white sm:hidden">{nActive}</span>
          )}
        </button>
        <div className="hidden sm:block">
          <SortMenu value={filters.sort} options={sortOptions} onChange={(sort: SortKey) => setFilters((f) => ({ ...f, sort }))} />
        </div>
      </div>

      {/* Popular searches, picked in Admin → Search */}
      {!filters.q && popularSearches.length > 0 && (
        <div className="no-scrollbar -mx-4 -mt-1 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 text-[12px] md:mx-0 md:gap-2 md:px-0 md:text-[13px]">
          <span className="shrink-0 pl-1 text-muted">Popular:</span>
          {popularSearches.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, q: k }))}
              className="press inline-flex h-7 shrink-0 items-center gap-1.5 rounded-pill border border-wine/15 bg-white px-3 text-ink-soft md:h-8 md:px-3.5 transition-colors hover:border-ink hover:text-ink"
            >
              <Search className="h-3 w-3 text-faint" aria-hidden />
              {k}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-8">
        {/* Desktop filters */}
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-32 rounded-[20px] border border-line bg-white px-5 pt-5 pb-2">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h2 className="font-display text-base font-medium text-ink">Filters</h2>
              {nActive > 0 && (
                <button type="button" onClick={clearAll} className="text-[13px] text-ink-soft underline decoration-line underline-offset-4 hover:text-ink hover:decoration-ink">
                  Clear all ({nActive})
                </button>
              )}
            </div>
            {chips.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-b border-line-soft py-3">
                {chips.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={c.remove}
                    aria-label={`Remove ${c.label}`}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-blush-soft px-2 text-[12px] text-ink hover:border-ink/40"
                  >
                    {c.label}
                    <X className="h-3 w-3 text-muted" aria-hidden />
                  </button>
                ))}
              </div>
            )}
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
                className="press inline-flex h-8 items-center gap-1.5 rounded-pill bg-blush px-3 text-[12px] font-semibold text-wine hover:bg-tint-berry lg:hidden"
              >
                {c.label}
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ))}
            {chips.length > 1 && (
              <button type="button" onClick={() => setFilters((f) => ({ ...emptyFilters, sort: f.sort }))} className="text-[12px] font-semibold text-berry hover:underline lg:hidden">
                Clear all
              </button>
            )}
            <span className="ml-auto sm:hidden">
              <SortMenu compact value={filters.sort} options={sortOptions} onChange={(sort: SortKey) => setFilters((f) => ({ ...f, sort }))} />
            </span>
          </div>

          {results.length > 0 ? (
            <div className="shop-grid -mx-1.5 grid grid-cols-2 gap-2 sm:mx-0 sm:gap-5 xl:grid-cols-3">
              {results.map((p, i) => (
                <ProductCard key={p.slug} product={p} priority={i < 3} className="rounded-[24px] border border-wine/10 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift" />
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
