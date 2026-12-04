import { Suspense } from "react";
import { MobileSignOut } from "@/components/account/account-nav";
import { WishlistGrid } from "@/components/account/wishlist-grid";
import { AccountSkeleton, RequireSession } from "@/components/account/require-session";

export const metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div className="flex flex-col">
      <Suspense fallback={<AccountSkeleton />}>
        <RequireSession next="/account/wishlist">{() => <WishlistGrid />}</RequireSession>
      </Suspense>
      <MobileSignOut />
    </div>
  );
}
