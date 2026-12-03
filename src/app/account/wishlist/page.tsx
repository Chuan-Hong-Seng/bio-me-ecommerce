import { Suspense } from "react";
import { WishlistGrid } from "@/components/account/wishlist-grid";
import { AccountSkeleton, RequireSession } from "@/components/account/require-session";

export const metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-serif text-[30px] font-medium tracking-[-0.02em] text-ink md:text-[40px]">Wishlist</h1>
        <p className="text-ink-soft">Products you have saved for later.</p>
      </div>
      <Suspense fallback={<AccountSkeleton />}>
        <RequireSession next="/account/wishlist">{() => <WishlistGrid />}</RequireSession>
      </Suspense>
    </div>
  );
}
