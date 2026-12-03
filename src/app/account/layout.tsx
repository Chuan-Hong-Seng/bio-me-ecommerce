import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";

export const metadata: Metadata = { title: { default: "My account", template: "%s · My account · BioMe" }, robots: { index: false } };

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-24 pt-8 md:px-6 md:pt-12">
      <p className="text-sm text-muted">My account</p>
      <div className="mt-6 grid gap-8 md:grid-cols-[220px_1fr] md:gap-12">
        <aside className="md:sticky md:top-32 md:self-start">
          <AccountNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </main>
  );
}
