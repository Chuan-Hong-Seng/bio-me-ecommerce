"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { signOut } from "@/lib/auth-client";

const tabs = [
  { href: "/account", label: "Personal Information" },
  { href: "/account/orders", label: "Order History" },
  { href: "/account/wishlist", label: "Wishlist" },
];

export function AccountNav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav aria-label="Account" className="flex items-end justify-between gap-6 border-b border-line">
      <div className="no-scrollbar -mb-px flex gap-7 overflow-x-auto md:gap-10">
        {tabs.map((t) => {
          const on = pathname === t.href || (t.href !== "/account" && pathname.startsWith(`${t.href}/`));
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`shrink-0 border-b-2 pb-3.5 text-sm transition-colors md:text-[15px] ${
                on ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
      <button
        type="button"
        onClick={async () => {
          await signOut();
          router.push("/");
          router.refresh();
        }}
        className="hidden shrink-0 items-center gap-1 pb-3.5 text-sm font-medium text-ink transition-colors hover:text-berry sm:inline-flex md:text-[15px]"
      >
        Sign Out
        <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}

/** Sign-out link for small screens, where the tab row has no room for it. */
export function MobileSignOut() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await signOut();
        router.push("/");
        router.refresh();
      }}
      className="mt-10 inline-flex items-center gap-1 text-sm font-medium text-ink sm:hidden"
    >
      Sign Out
      <ChevronRight className="h-4 w-4" aria-hidden />
    </button>
  );
}
