import type { Metadata } from "next";
import { WishlistGrid } from "@/components/account/wishlist-grid";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

/** Wishlist for everyone: guests keep it in this browser, customers in their account. */
export default function WishlistPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 pb-16 pt-6 md:gap-8 md:px-6 md:pb-24 md:pt-12">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-[30px] font-medium tracking-[-0.02em] text-ink md:text-[40px]">Wishlist</h1>
        <p className="text-ink-soft">Products you have saved for later.</p>
      </div>
      <WishlistGrid showGuestNote />
    </main>
  );
}
