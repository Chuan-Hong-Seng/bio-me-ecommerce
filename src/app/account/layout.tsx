import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountWelcome, WelcomeLine } from "@/components/account/account-header";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { title: { default: "My account", template: "%s · My account · BioMe" }, robots: { index: false } };

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-16 pt-6 md:px-6 md:pb-24 md:pt-14">
      <Suspense fallback={<WelcomeLine />}>
        <AccountWelcome />
      </Suspense>
      <h1 className="mt-1 text-[24px] md:mt-2 font-medium tracking-[-0.02em] text-ink md:text-[34px]">My Account</h1>
      <div className="mt-5 md:mt-10">
        {/* The tabs read the URL, which dynamic routes such as an order page only know per request. */}
        <Suspense fallback={<div className="h-[46px] border-b border-line" />}>
          <AccountNav />
        </Suspense>
      </div>
      <div className="pt-5 md:pt-12">{children}</div>
    </main>
  );
}
