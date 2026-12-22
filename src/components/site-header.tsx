"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ChevronRight, Heart, LayoutGrid, Menu, ShoppingBag, Star, User, X } from "lucide-react";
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
      className={`press hidden h-11 w-11 items-center justify-center overflow-hidden rounded-full text-wine hover:bg-white/60 sm:flex ${active ? activeIcon : ""}`}
    >
      {name && image ? (
        <Image src={image} alt="" width={44} height={44} sizes="44px" className="h-full w-full rounded-full object-cover" />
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
  const { goals, products } = useCatalog();
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const dialog = menu.current!;
    dialog.showModal();
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      dialog.close();
    };
  }, [open]);
  const textLinks = goals.map((g) => ({ href: `/shop?goal=${g.id}`, label: g.label }));

  return (
    <header className="sticky top-0 z-30 has-[[role=dialog]]:z-50 border-b border-line bg-paper/95 backdrop-blur">
      <div className="flex h-[64px] items-stretch md:h-[84px]">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-haspopup="dialog" aria-expanded={open} className="flex w-14 items-center justify-center bg-blush text-wine lg:hidden">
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
          <dialog
            ref={menu}
            aria-label="Menu"
            onCancel={() => setOpen(false)}
            onClick={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
            className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-wine-deep/45"
          >
            <div className="flex h-full w-[min(100%,22.5rem)] flex-col overflow-hidden rounded-r-[28px] bg-paper shadow-[8px_0_32px_rgb(28_28_26/0.12)]">
              <div className="flex items-center justify-between px-5 pt-[max(16px,env(safe-area-inset-top))] pb-3">
                <Link href="/" onClick={() => setOpen(false)}>
                  <Image src="/images/brand/logo-dark.png" alt="BioMe wellness" width={1140} height={565} className="h-10 w-auto" />
                </Link>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="flex size-11 items-center justify-center rounded-full border border-line bg-white text-wine">
                  <X className="size-5" aria-hidden />
                </button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 pb-4">
                <nav aria-label="Shop" className="flex flex-col gap-2.5">
                  <Link href="/shop" onClick={() => setOpen(false)} className="press flex min-h-12 items-center justify-between rounded-pill bg-berry px-5 font-display text-[15px] font-semibold text-white">
                    Shop all products <ArrowRight className="size-5" aria-hidden />
                  </Link>
                  <div className="grid grid-cols-3 gap-2">
                    {pills.filter((p) => !p.grid).map((p) => (
                      <Link
                        key={p.href}
                        href={p.href}
                        onClick={() => setOpen(false)}
                        aria-current={active(p.href) ? "page" : undefined}
                        className={`press flex min-h-10 items-center justify-center rounded-pill px-2 font-display text-[13px] font-semibold ${active(p.href) ? activePill : p.star ? "border border-wine/15 bg-white" : p.className}`}
                      >
                        {p.label}
                      </Link>
                    ))}
                  </div>
                </nav>
                <nav aria-label="Shop by goal" className="flex flex-col gap-2">
                  <p className="px-1 font-display text-[11px] font-semibold tracking-[0.16em] text-muted">SHOP BY GOAL</p>
                  {goals.map((g) => {
                    const href = `/shop?goal=${g.id}`;
                    const photo = products.find((p) => p.goal === g.id)?.images.card;
                    const on = active(href);
                    return (
                      <Link
                        key={g.id}
                        href={href}
                        onClick={() => setOpen(false)}
                        aria-current={on ? "page" : undefined}
                        className={`press flex items-center gap-3 rounded-2xl border px-2.5 py-2 ${on ? "border-berry bg-mint" : "border-line bg-white"}`}
                      >
                        {photo ? (
                          <Image src={photo} alt="" width={48} height={48} className="size-12 shrink-0 rounded-xl object-cover" />
                        ) : (
                          <span className="size-12 shrink-0 rounded-xl bg-blush" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-[15px] font-semibold text-ink">{g.label}</span>
                          <span className="block truncate text-[12px] text-muted">{g.blurb}</span>
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                      </Link>
                    );
                  })}
                </nav>
              </div>
              <div className="border-t border-line bg-paper px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">
                <Link href={session?.user ? "/account" : "/sign-in"} onClick={() => setOpen(false)} className="press flex min-h-12 items-center gap-3 rounded-2xl bg-mint px-3.5 text-sm font-medium text-ink">
                  {session?.user.image ? (
                    <Image src={session.user.image} alt="" width={32} height={32} className="size-8 rounded-full object-cover" />
                  ) : (
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-berry">
                      <User className="size-4" aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{session?.user ? `My account · ${session.user.name.split(" ")[0]}` : "Sign in or create an account"}</span>
                  <ChevronRight className="size-4 shrink-0" aria-hidden />
                </Link>
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </header>
  );
}
