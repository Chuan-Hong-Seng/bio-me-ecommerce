"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { useCatalog } from "./catalog-provider";
import { pricing } from "@/lib/promotions";
import { matchesQuery } from "@/lib/search";
import { formatPrice } from "@/lib/store-config";
import { logSearch } from "@/app/search-actions";

/**
 * Search icon in the header. Opens a full-width bar that drops down under the
 * header (positioned against the sticky <header>), with suggestions and products.
 */
export function SearchPanel() {
  const { products, goals, popularSearches: popular, today } = useCatalog();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const term = q.trim();
  const hits = term ? products.filter((p) => matchesQuery(p, term)) : products.slice(0, 4);
  const suggestions = term
    ? [...new Set([...popular, ...goals.map((g) => g.label)])].filter((s) => s.toLowerCase().includes(term.toLowerCase()) && s.toLowerCase() !== term.toLowerCase())
    : popular;

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQ("");
  };
  const submit = (t: string) => {
    close();
    router.push(t.trim() ? `/shop?q=${encodeURIComponent(t.trim())}` : "/shop");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-label={open ? "Close search" : "Search products"}
        aria-expanded={open}
        className="press flex h-11 w-11 items-center justify-center rounded-full border border-wine/15 bg-sun text-wine"
      >
        {open ? <X className="h-5 w-5" strokeWidth={2} aria-hidden /> : <Search className="h-5 w-5" strokeWidth={2} aria-hidden />}
      </button>

      {open && (
        <>
          {/* Dims the page below the header; click to close. */}
          <button type="button" aria-label="Close search" tabIndex={-1} onClick={close} className="absolute inset-x-0 top-full h-[100svh] cursor-default bg-wine-deep/25" />

          <div role="dialog" aria-label="Search" className="animate-pop-in absolute inset-x-0 top-full max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain border-b border-line bg-paper shadow-[0_24px_40px_-24px_color-mix(in_oklab,var(--color-wine)_25%,transparent)]">
            <div className="mx-auto max-w-[1440px] px-4 pb-8 pt-5 md:px-6 md:pb-10 md:pt-7">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(q);
                }}
                className="flex items-center gap-3 border-b border-ink/15 pb-3 focus-within:border-ink md:gap-4"
              >
                <Search className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.7} aria-hidden />
                <input
                  ref={inputRef}
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search BioMe"
                  aria-label="Search products"
                  className="min-w-0 flex-1 bg-transparent text-lg font-normal text-ink outline-none placeholder:text-faint md:text-xl [&::-webkit-search-cancel-button]:hidden"
                />
                {q && (
                  <button type="button" onClick={() => { setQ(""); inputRef.current?.focus(); }} className="shrink-0 text-sm text-muted hover:text-ink">
                    Clear
                  </button>
                )}
              </form>

              <div className="mt-6 grid grid-cols-1 gap-8 wrap-anywhere md:mt-8 md:grid-cols-[200px_minmax(0,1fr)] md:gap-12">
                <div>
                  <p className="mb-3 text-xs text-muted">{term ? "Suggestions" : "Popular searches"}</p>
                  {suggestions.length > 0 ? (
                    <ul className="flex flex-wrap gap-x-5 gap-y-2 md:flex-col md:gap-2.5">
                      {suggestions.slice(0, 6).map((s) => (
                        <li key={s}>
                          <button type="button" onClick={() => submit(s)} className="text-[15px] text-ink hover:text-berry hover:underline hover:underline-offset-4">
                            {s}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-faint">No suggestions</p>
                  )}
                </div>

                <div>
                  <div className="mb-3 flex items-baseline justify-between gap-4">
                    <p className="text-xs text-muted">
                      {term ? `${hits.length} ${hits.length === 1 ? "product" : "products"}` : "Popular products"}
                    </p>
                    {term && hits.length > 0 && (
                      <button type="button" onClick={() => submit(q)} className="inline-flex items-center gap-1.5 text-sm text-ink hover:text-berry">
                        See all results <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    )}
                  </div>
                  {hits.length > 0 ? (
                    <ul className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain md:grid md:grid-cols-4 md:gap-5 md:overflow-visible">
                      {hits.slice(0, 4).map((p) => (
                        <li key={p.slug} className="w-[42%] max-w-[190px] md:max-w-none shrink-0 snap-start md:w-auto">
                          <Link
                            href={`/products/${p.slug}`}
                            onClick={() => {
                              if (term) void logSearch(term);
                              close();
                            }}
                            className="group flex h-full flex-col gap-2.5"
                          >
                            <span className="relative aspect-square overflow-hidden rounded-2xl bg-blush">
                              <Image src={p.images.card} alt="" fill sizes="(min-width: 768px) 240px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                            </span>
                            <span className="flex flex-1 flex-col gap-0.5">
                              <span className="text-sm font-medium leading-snug text-ink group-hover:text-berry">{p.name}</span>
                              <span className="mt-auto text-xs text-muted">{formatPrice(pricing(p, today).current)}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-[15px] text-muted">
                      Nothing matches “{term}”. Try an ingredient like biotin, or a goal like sleep.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
