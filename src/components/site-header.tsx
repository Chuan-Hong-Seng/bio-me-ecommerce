"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useCartCount } from "@/lib/cart";
import { goals } from "@/lib/products";
import { store } from "@/lib/store-config";
import { Wordmark } from "./wordmark";

const nav = [{ href: "/shop", label: "Shop all" }, ...goals.map((g) => ({ href: `/shop?goal=${g.id}`, label: g.label }))];

export function SiteHeader() {
  const count = useCartCount();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
      <div className="bg-wine px-4 py-2 text-center text-xs tracking-wide text-white/85">
        <span className="hidden sm:inline">{store.trustLine} · </span>Pay by mobile wallet, bank transfer or cash on delivery
      </div>
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="press -ml-2 flex h-10 w-10 items-center justify-center rounded-full text-wine hover:bg-blush md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>

        <Link href="/" aria-label="BioMe home" className="max-md:mx-auto">
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="ml-8 hidden items-center gap-1 md:flex">
          {nav.map((n) => {
            const active = n.href === "/shop" && pathname === "/shop";
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${active ? "bg-blush text-berry" : "text-ink-soft hover:text-berry"}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/cart"
          aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
          className="press relative flex h-11 w-11 items-center justify-center rounded-full bg-berry text-white hover:bg-berry-deep md:ml-auto"
        >
          <ShoppingBag className="h-5 w-5" aria-hidden />
          {count > 0 && (
            <span className="animate-pop-in absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-paper bg-wine px-1 text-[10px] font-bold">
              {count}
            </span>
          )}
        </Link>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-wine-deep/40" />
          <div className="animate-pop-in absolute inset-y-0 left-0 flex w-[82%] max-w-[320px] flex-col gap-6 bg-paper p-5">
            <div className="flex items-center justify-between">
              <Wordmark />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-blush">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <nav aria-label="Mobile" className="flex flex-col">
              {nav.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="border-b border-line-soft py-3.5 text-[17px] font-medium text-ink">
                  {n.label}
                </Link>
              ))}
            </nav>
            <p className="mt-auto font-display text-lg italic text-rose">{store.tagline}</p>
          </div>
        </div>
      )}
    </header>
  );
}
