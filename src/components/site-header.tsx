"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, LayoutGrid, Menu, ShoppingBag, Star, User, X } from "lucide-react";
import { SearchPanel } from "./search-panel";
import { useSession } from "@/lib/auth-client";
import { useCartCount } from "@/lib/cart";
import { useCatalog } from "./catalog-provider";
import { store } from "@/lib/store-config";
import { useWishlist } from "@/lib/wishlist";

/** Bold pill links on the left of the nav. */
const pills = [
  { href: "/shop?sort=new", label: "New", className: "border border-wine/15 bg-coral text-wine", dot: true },
  { href: "/#bestsellers", label: "Bestsellers", className: "text-wine", star: true },
  { href: "/shop?sale=1", label: "Sale", className: "border border-wine/15 bg-sun text-wine" },
  { href: "/#goals", label: "Shop by goal", className: "border border-wine/15 bg-mint text-wine", grid: true },
];

/** Shop filters that decide which nav link is "current". */
const SHOP_KEYS = ["goal", "sale", "sort"] as const;

/** Whether a header link points at the page (and shop filter) being viewed. */
function isActive(href: string, pathname: string, search: URLSearchParams | null) {
  const url = new URL(href, "http://x");
  if (url.hash) return false;
  if (url.pathname === "/account") return pathname.startsWith("/account") && pathname !== "/account/wishlist";
  if (url.pathname === "/wishlist") return pathname === "/wishlist" || pathname === "/account/wishlist";
  if (url.pathname !== pathname) return false;
  if (pathname !== "/shop") return true;
  if (!search) return false;
  return SHOP_KEYS.every((k) => (url.searchParams.get(k) ?? "") === (search.get(k) ?? ""));
}

const activePill = "border border-ink bg-ink text-white";
const activeIcon = "bg-white ring-1 ring-ink/25 shadow-card";

function Logo() {
  return (
    <Link href="/" className="flex h-full shrink-0 items-center px-4 md:px-6">
      <Image src="/images/brand/logo-dark.png" alt="BioMe wellness" width={1140} height={565} priority className="h-[42px] w-auto md:h-[54px]" />
    </Link>
  );
}

/** Person icon: the customer's initial when signed in, otherwise a link to sign in. */
function AccountLink({ active }: { active: boolean }) {
  const { data } = useSession();
  const name = data?.user.name;
  const image = data?.user.image;
  return (
    <Link
      href={name ? "/account" : "/sign-in"}
      aria-label={name ? `My account, ${name}` : "Sign in"}
      aria-current={active ? "page" : undefined}
      className={`press hidden h-11 w-11 items-center justify-center rounded-full text-wine hover:bg-white/60 sm:flex ${active ? activeIcon : ""}`}
    >
      {name && image ? (
        <Image src={image} alt="" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
      ) : name ? (
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-wine text-sm font-medium text-white">{name.trim().charAt(0).toUpperCase()}</span>
      ) : (
        <User className="h-6 w-6" strokeWidth={2} aria-hidden />
      )}
    </Link>
  );
}

/** Heart with the number of saved products (signed in or not). */
function WishlistLink({ active }: { active: boolean }) {
  const { items } = useWishlist();
  const n = items.length;
  return (
    <Link
      href="/wishlist"
      aria-label={`Wishlist, ${n} ${n === 1 ? "item" : "items"}`}
      aria-current={active ? "page" : undefined}
      className={`press relative flex h-11 w-11 items-center justify-center rounded-full text-wine hover:bg-white/60 ${active ? activeIcon : ""}`}
    >
      <Heart className="h-[22px] w-[22px]" strokeWidth={1.9} aria-hidden />
      {n > 0 && (
        <span className="animate-pop-in absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-berry px-1 text-[10px] font-semibold text-white">{n}</span>
      )}
    </Link>
  );
}

/** Reads the shop filters from the URL; kept in its own Suspense boundary. */
function HeaderWithSearch() {
  return <HeaderView search={useSearchParams()} pathname={usePathname()} />;
}

export function SiteHeader() {
  return (
    <Suspense fallback={<HeaderView search={null} pathname="" />}>
      <HeaderWithSearch />
    </Suspense>
  );
}

function HeaderView({ search, pathname }: { search: URLSearchParams | null; pathname: string }) {
  const { data: session } = useSession();
  const count = useCartCount();
  const [open, setOpen] = useState(false);
  const active = (href: string) => isActive(href, pathname, search);
  const { goals } = useCatalog();
  const textLinks = goals.map((g) => ({ href: `/shop?goal=${g.id}`, label: g.label }));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="flex h-[64px] items-stretch md:h-[84px]">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="flex w-14 items-center justify-center bg-blush text-wine lg:hidden">
          <Menu className="h-6 w-6" aria-hidden />
        </button>
        <Logo />

        <nav aria-label="Main" className="no-scrollbar hidden flex-1 items-center gap-2.5 overflow-x-auto border-l border-wine/15 px-4 lg:flex xl:gap-3.5">
          {pills.map((p) => {
            const on = active(p.href);
            return (
              <Link
                key={p.label}
                href={p.href}
                aria-current={on ? "page" : undefined}
                className={`press inline-flex h-11 shrink-0 items-center gap-1.5 rounded-pill px-4 font-display text-[14px] font-medium tracking-[0.04em] transition-colors ${on ? activePill : p.className}`}
              >
                {p.dot && <span className={`h-1.5 w-1.5 rounded-full ${on ? "bg-white" : "bg-wine"}`} />}
                {p.star && <Star className={`h-4 w-4 ${on ? "fill-white text-white" : "fill-berry text-berry"}`} aria-hidden />}
                {p.grid && <LayoutGrid className="h-4 w-4" aria-hidden />}
                {p.label.toUpperCase()}
              </Link>
            );
          })}
          {textLinks.map((l) => {
            const on = active(l.href);
            return (
              <Link
                key={l.label}
                href={l.href}
                aria-current={on ? "page" : undefined}
                className={`hidden shrink-0 px-1 font-display text-[14px] font-semibold tracking-[0.04em] underline-offset-[10px] hover:text-berry min-[1400px]:inline-block ${
                  on ? "text-berry underline decoration-berry decoration-2" : "text-wine"
                }`}
              >
                {l.label.toUpperCase()}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 bg-blush px-3 md:gap-2.5 md:border-l md:border-wine/15 md:bg-mint md:px-5">
          <span className="hidden font-display text-sm font-semibold text-wine 2xl:inline">{store.currencyLabel}</span>
          <SearchPanel />
          <AccountLink active={active("/account") || pathname === "/sign-in" || pathname === "/sign-up"} />
          <WishlistLink active={active("/wishlist")} />
          <Link
            href="/cart"
            aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
            aria-current={pathname === "/cart" ? "page" : undefined}
            className={`press relative flex h-11 w-11 items-center justify-center rounded-full border ${pathname === "/cart" ? "border-ink bg-ink text-white" : "border-wine/15 bg-sun text-wine"}`}
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={2.4} aria-hidden />
            {count > 0 && (
              <span className="animate-pop-in absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-berry px-1 text-[10px] font-bold text-white">{count}</span>
            )}
          </Link>
        </div>
      </div>

      {open &&
        // Portalled to <body>: the header's backdrop blur would otherwise trap this fixed overlay inside the header.
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-wine-deep/45" />
            <div className="animate-pop-in absolute inset-y-0 left-0 flex w-[86%] max-w-[340px] flex-col gap-5 overflow-y-auto bg-blush p-5">
              <div className="flex items-center justify-between">
                <Image src="/images/brand/logo-dark.png" alt="BioMe wellness" width={1140} height={565} className="h-12 w-auto" />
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
                    aria-current={active(p.href) ? "page" : undefined}
                    className={`inline-flex h-10 items-center gap-1.5 rounded-pill px-4 font-display text-sm font-medium tracking-wide ${
                      active(p.href) ? activePill : `${p.className} ${p.star ? "border border-wine/15 bg-white" : ""}`
                    }`}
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
                    aria-current={active(`/shop?goal=${g.id}`) ? "page" : undefined}
                    className={`flex items-baseline justify-between border-b border-wine/10 py-3.5 font-display text-lg font-bold ${active(`/shop?goal=${g.id}`) ? "text-berry" : "text-wine"}`}
                  >
                    {g.label.toUpperCase()}
                    <span className="font-sans text-xs font-normal text-muted">{g.blurb}</span>
                  </Link>
                ))}
              </nav>
              <Link href={session?.user ? "/account" : "/sign-in"} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3.5 text-[15px] font-medium text-ink">
                {session?.user.image ? (
                  <Image src={session.user.image} alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <User className="h-5 w-5" strokeWidth={1.8} aria-hidden />
                )}
                {session?.user ? `My account · ${session.user.name.split(" ")[0]}` : "Sign in or create an account"}
              </Link>
              <p className="mt-auto font-serif text-lg italic text-berry">{store.tagline}</p>
            </div>
          </div>,
          document.body,
        )}
    </header>
  );
}
