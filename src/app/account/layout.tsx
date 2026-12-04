import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountWelcome, WelcomeLine } from "@/components/account/account-header";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { title: { default: "My account", template: "%s · My account · BioMe" }, robots: { index: false } };

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-24 pt-10 md:px-6 md:pt-14">
      <Suspense fallback={<WelcomeLine />}>
        <AccountWelcome />
      </Suspense>
      <h1 className="mt-2 text-[28px] font-medium tracking-[-0.02em] text-ink md:text-[34px]">My Account</h1>
      <div className="mt-8 md:mt-10">
        <AccountNav />
      </div>
      <div className="pt-8 md:pt-12">{children}</div>
    </main>
  );
}
