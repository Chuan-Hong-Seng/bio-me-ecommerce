"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, LogOut, Package, User } from "lucide-react";
import { signOut } from "@/lib/auth-client";

const tabs = [
  { href: "/account", label: "My details", icon: User },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
];

export function AccountNav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav aria-label="Account" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:border-b-0 md:px-0">
      {tabs.map((t) => {
        const on = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 border-b-2 px-3 py-3 text-[15px] transition-colors md:rounded-xl md:border-b-0 md:px-4 ${
              on ? "border-ink font-medium text-ink md:bg-blush-soft" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            <t.icon className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden />
            {t.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={async () => {
          await signOut();
          router.push("/");
          router.refresh();
        }}
        className="flex shrink-0 items-center gap-3 px-3 py-3 text-[15px] text-muted transition-colors hover:text-ink md:mt-4 md:border-t md:border-line md:px-4 md:pt-5"
      >
        <LogOut className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden />
        Sign out
      </button>
    </nav>
  );
}
