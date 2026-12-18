"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, FileBadge, FolderTree, LayoutDashboard, LogOut, Package, Receipt, Search, ShoppingBag, SlidersHorizontal, Store, Tag, Truck, Users } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { Tooltip, TooltipBubble } from "./tooltip";

const sections = [
  {
    title: "Overview",
    links: [
      {
        href: "/admin",
        label: "Dashboard",
        icon: LayoutDashboard,
        external: false,
      },
    ],
  },
  {
    title: "Sales",
    links: [
      { href: "/admin/orders", label: "Orders", icon: Receipt, external: false },
      { href: "/admin/certificate-requests", label: "Certificate requests", icon: FileBadge, external: false },
    ],
  },
  {
    title: "Catalogue",
    links: [
      {
        href: "/admin/products",
        label: "Products",
        icon: Package,
        external: false,
      },
      {
        href: "/admin/categories",
        label: "Categories",
        icon: FolderTree,
        external: false,
      },
      {
        href: "/admin/product-options",
        label: "Product options",
        icon: SlidersHorizontal,
        external: false,
      },
    ],
  },
  {
    title: "Marketing",
    links: [
      { href: "/admin/promotions", label: "Promotions", icon: Tag, external: false },
      { href: "/admin/search", label: "Search", icon: Search, external: false },
      { href: "/admin/delivery", label: "Delivery", icon: Truck, external: false },
    ],
  },
  { title: "People", links: [{ href: "/admin/users", label: "Users", icon: Users, external: false }] },
  {
    title: "Storefront",
    links: [
      { href: "/", label: "Home page", icon: Store, external: true },
      { href: "/shop", label: "Shop", icon: ShoppingBag, external: true },
    ],
  },
];

function useSignOut() {
  const router = useRouter();
  return async () => {
    await signOut();
    router.push("/admin/sign-in");
    router.refresh();
  };
}

/** Sidebar links on a dark panel; `user` is the signed-in admin card shown at the bottom. */
export function AdminNav({ user }: { user: React.ReactNode }) {
  const pathname = usePathname();
  const out = useSignOut();
  const on = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <nav aria-label="Admin" className="flex min-h-0 flex-1 flex-col gap-4 text-[13px]">
      {/* Links scroll on short screens so the account card below stays in reach. Collapsed
          mode keeps overflow visible: its hover labels sit outside the sidebar. */}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-7 px-1 [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin] group-data-[collapsed=false]/sb:overflow-y-auto group-data-[collapsed=true]/sb:gap-4">
      {sections.map((s) => (
        <div key={s.title} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-[10px] font-medium tracking-[0.16em] whitespace-nowrap text-white/40 uppercase group-data-[collapsed=true]/sb:hidden">{s.title}</p>
          <span aria-hidden className="mx-auto mb-2 hidden h-px w-6 bg-white/15 group-data-[collapsed=true]/sb:block" />
          {s.links.map((l) => {
            const active = !l.external && on(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                target={l.external ? "_blank" : undefined}
                aria-current={active ? "page" : undefined}
                aria-label={l.label}
                className={`group/tip group relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors group-data-[collapsed=true]/sb:justify-center group-data-[collapsed=true]/sb:px-0 ${
                  active ? "bg-white/12 font-medium text-white" : "text-white/65 hover:bg-white/6 hover:text-white"
                }`}
              >
                {active && <span aria-hidden className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r bg-[#9fd4b4]" />}
                <l.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden />
                <span className="flex-1 whitespace-nowrap group-data-[collapsed=true]/sb:hidden">{l.label}</span>
                {l.external && <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60 group-data-[collapsed=true]/sb:hidden" aria-hidden />}
                <TooltipBubble label={l.external ? `${l.label} (opens in new tab)` : l.label} side="right" className="hidden group-data-[collapsed=true]/sb:block" />
              </Link>
            );
          })}
        </div>
      ))}
      </div>

      <div className="mt-auto flex shrink-0 items-center gap-2 rounded-xl bg-white/6 p-2.5 group-data-[collapsed=true]/sb:flex-col group-data-[collapsed=true]/sb:px-1.5">
        <div className="min-w-0 flex-1">{user}</div>
        <Tooltip label="Sign out" side="right">
          <button
            type="button"
            onClick={out}
            aria-label="Sign out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          </button>
        </Tooltip>
      </div>
    </nav>
  );
}

const crumbs: [RegExp, string][] = [
  [/^\/admin\/products\/new/, "Products / Add product"],
  [/^\/admin\/products\/[^/]+\/edit/, "Products / Edit"],
  [/^\/admin\/products\/[^/]+/, "Products / Details"],
  [/^\/admin\/products/, "Products"],
  [/^\/admin\/categories/, "Categories"],
  [/^\/admin\/product-options/, "Product options"],
  [/^\/admin\/certificate-requests/, "Certificate requests"],
  [/^\/admin\/promotions/, "Promotions"],
  [/^\/admin\/search/, "Search"],
  [/^\/admin\/delivery/, "Delivery"],
  [/^\/admin\/orders\/[^/]+/, "Orders / Details"],
  [/^\/admin\/orders/, "Orders"],
  [/^\/admin\/users\/[^/]+/, "Users / Profile"],
  [/^\/admin\/users/, "Users"],
];

/** Page name in the top bar. */
export function AdminCrumb() {
  const pathname = usePathname();
  const label = crumbs.find(([p]) => p.test(pathname))?.[1] ?? "Dashboard";
  return <span className="text-ink">{label}</span>;
}

/** Links for small screens, where the sidebar is hidden. */
export function AdminMobileNav() {
  const pathname = usePathname();
  const items = sections.flatMap((s) => s.links).filter((l) => !l.external);
  const on = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto border-b border-line bg-white px-4 py-2 lg:hidden">
      {items.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={on(l.href) ? "page" : undefined}
          className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[13px] ${on(l.href) ? "bg-berry-deep text-white" : "text-ink-soft hover:bg-blush"}`}
        >
          <l.icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

/** Sign-out button for small screens, where the sidebar is hidden. */
export function AdminSignOut() {
  const out = useSignOut();
  return (
    <span className="lg:hidden">
      <Tooltip label="Sign out" side="bottom">
        <button type="button" onClick={out} aria-label="Sign out" className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-danger-soft hover:text-danger">
          <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </button>
      </Tooltip>
    </span>
  );
}
