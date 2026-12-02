"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { goals, products } from "@/lib/products";
import { matchesQuery } from "@/lib/search";

const popular = ["Biotin", "Collagen", "Sleep", "Zinc", "Vegan"];

/** Search button in the header that opens a panel with live suggestions. */
export function SearchPanel() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const hits = q.trim() ? products.filter((p) => matchesQuery(p, q)).slice(0, 5) : [];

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
  const submit = (term: string) => {
    close();
    router.push(term.trim() ? `/shop?q=${encodeURIComponent(term.trim())}` : "/shop");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search products"
        aria-expanded={open}
        className="press flex h-11 w-11 items-center justify-center rounded-full border-2 border-wine bg-sun text-wine"
      >
        <Search className="h-5 w-5" strokeWidth={2.4} aria-hidden />
      </button>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search">
          <button type="button" aria-label="Close search" onClick={close} className="absolute inset-0 bg-wine-deep/40" />
          <div className="animate-pop-in relative mx-auto mt-3 w-[calc(100%-24px)] max-w-[720px] overflow-hidden rounded-[28px] border-2 border-wine bg-white shadow-lift md:mt-24">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                submit(q);
              }}
              className="flex items-center gap-3 border-b-2 border-line-soft px-4 md:px-6"
            >
              <Search className="h-5 w-5 shrink-0 text-wine" aria-hidden />
              <input
                ref={inputRef}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products, ingredients or goals"
                aria-label="Search products"
                className="h-16 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint md:text-lg [&::-webkit-search-cancel-button]:hidden"
              />
              <button type="button" onClick={close} aria-label="Close search" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-wine">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </form>

            <div className="max-h-[65svh] overflow-y-auto p-4 md:p-6">
              {!q.trim() ? (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2.5">
                    <span className="font-display text-xs font-extrabold tracking-[0.12em] text-berry">POPULAR SEARCHES</span>
                    <div className="flex flex-wrap gap-2">
                      {popular.map((t) => (
                        <button key={t} type="button" onClick={() => submit(t)} className="press h-9 rounded-pill border-2 border-line px-4 text-sm font-semibold text-ink hover:border-wine">
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <span className="font-display text-xs font-extrabold tracking-[0.12em] text-berry">SHOP BY GOAL</span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {goals.map((g) => (
                        <Link
                          key={g.id}
                          href={`/shop?goal=${g.id}`}
                          onClick={close}
                          className="flex flex-col rounded-2xl bg-blush-soft px-4 py-3 hover:bg-blush"
                        >
                          <span className="font-display font-bold text-wine">{g.label}</span>
                          <span className="text-xs text-muted">{g.blurb}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : hits.length > 0 ? (
                <ul className="flex flex-col gap-1.5">
                  {hits.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/products/${p.slug}`} onClick={close} className="flex items-center gap-3.5 rounded-2xl p-2 hover:bg-blush-soft">
                        <Image src={p.images.card} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                        <span className="flex min-w-0 flex-col">
                          <span className="font-display font-bold text-ink">{p.name}</span>
                          <span className="truncate text-sm text-muted">{p.tagline}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <button
                      type="submit"
                      onClick={() => submit(q)}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-pill bg-wine py-3 font-display text-sm font-bold tracking-[0.06em] text-white hover:bg-berry"
                    >
                      SEE ALL RESULTS FOR “{q.trim().toUpperCase()}” <ArrowRight className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                </ul>
              ) : (
                <p className="py-6 text-center text-muted">
                  No products match “{q.trim()}”. Try an ingredient like <b className="text-ink">biotin</b> or a goal like <b className="text-ink">sleep</b>.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
