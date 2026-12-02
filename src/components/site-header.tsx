"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutGrid, Menu, Search, ShoppingBag, Star, User, X } from "lucide-react";
import { useCartCount } from "@/lib/cart";
import { goals } from "@/lib/products";
import { store } from "@/lib/store-config";

/** Bold pill links on the left of the nav. */
const pills = [
  { href: "/shop?sort=new", label: "New", className: "border-2 border-wine bg-coral text-wine", dot: true },
  { href: "/shop", label: "Bestsellers", className: "text-wine", star: true },
  { href: "/shop?goal=beauty", label: "Beauty", className: "-rotate-2 border-2 border-wine bg-sun text-wine shadow-[3px_3px_0_var(--color-wine)]" },
  { href: "/#goals", label: "Shop by goal", className: "border-2 border-wine bg-mint text-wine", grid: true },
];

const textLinks = goals.filter((g) => g.id !== "beauty").map((g) => ({ href: `/shop?goal=${g.id}`, label: g.label }));

function Logo() {
  return (
    <Link href="/" className="flex h-full shrink-0 items-center bg-berry px-4 md:px-6">
      <Image src="/images/brand/logo-white.png" alt="BioMe wellness" width={1150} height={575} priority className="h-[46px] w-auto md:h-[60px]" />
    </Link>
  );
}

export function SiteHeader() {
  const count = useCartCount();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b-2 border-wine bg-blush">
      <div className="flex h-[64px] items-stretch md:h-[84px]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="flex w-14 items-center justify-center bg-blush text-wine lg:hidden"
        >
          <Menu className="h-6 w-6" aria-hidden />
        </button>
        <Logo />

        <nav aria-label="Main" className="no-scrollbar hidden flex-1 items-center gap-3 overflow-x-auto border-l-2 border-wine px-5 lg:flex xl:gap-4">
          {pills.map((p) => (
            <Link
              key={p.label}
              href={p.href}
              className={`press inline-flex h-11 shrink-0 items-center gap-1.5 rounded-pill px-4 font-display text-[15px] font-extrabold tracking-[0.04em] ${p.className} ${
                p.star && pathname === "/shop" ? "underline decoration-berry decoration-[3px] underline-offset-[10px]" : ""
              }`}
            >
              {p.dot && <span className="h-1.5 w-1.5 rounded-full bg-wine" />}
              {p.star && <Star className="h-4 w-4 fill-berry text-berry" aria-hidden />}
              {p.grid && <LayoutGrid className="h-4 w-4" aria-hidden />}
              {p.label.toUpperCase()}
            </Link>
          ))}
          {textLinks.map((l) => (
            <Link key={l.label} href={l.href} className="shrink-0 px-2 font-display text-[15px] font-semibold tracking-[0.06em] text-wine hover:text-berry">
              {l.label.toUpperCase()}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 bg-blush px-3 md:gap-2.5 md:border-l-2 md:border-wine md:bg-mint md:px-5">
          <span className="hidden font-display text-sm font-semibold text-wine xl:inline">{store.currency}</span>
          <Link href="/shop" aria-label="Search products" className="press hidden h-11 w-11 items-center justify-center rounded-full border-2 border-wine bg-sun text-wine sm:flex">
            <Search className="h-5 w-5" strokeWidth={2.4} aria-hidden />
          </Link>
          <span className="hidden h-11 w-11 items-center justify-center text-wine sm:flex" aria-hidden title="Accounts are coming soon">
            <User className="h-6 w-6" strokeWidth={2} />
          </span>
          <Link
            href="/cart"
            aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
            className="press relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-wine bg-sun text-wine"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={2.4} aria-hidden />
            {count > 0 && (
              <span className="animate-pop-in absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-berry px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-wine-deep/45" />
          <div className="animate-pop-in absolute inset-y-0 left-0 flex w-[86%] max-w-[340px] flex-col gap-5 overflow-y-auto bg-blush p-5">
            <div className="flex items-center justify-between">
              <Image src="/images/brand/logo-berry.png" alt="BioMe wellness" width={1150} height={575} className="h-12 w-auto" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-wine">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {pills.map((p) => (
                <Link
                  key={p.label}
                  href={p.href}
                  onClick={() => setOpen(false)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-pill px-4 font-display text-sm font-extrabold tracking-wide ${p.className.replace("-rotate-2", "")} ${p.star ? "border-2 border-wine bg-white" : ""}`}
                >
                  {p.label.toUpperCase()}
                </Link>
              ))}
            </div>
            <nav aria-label="Mobile" className="flex flex-col">
              {goals.map((g) => (
                <Link
                  key={g.id}
                  href={`/shop?goal=${g.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-baseline justify-between border-b-2 border-wine/10 py-3.5 font-display text-lg font-bold text-wine"
                >
                  {g.label.toUpperCase()}
                  <span className="font-sans text-xs font-normal text-muted">{g.blurb}</span>
                </Link>
              ))}
            </nav>
            <p className="mt-auto font-serif text-lg italic text-berry">{store.tagline}</p>
          </div>
        </div>
      )}
    </header>
  );
}
