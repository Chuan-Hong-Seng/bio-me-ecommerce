"use client";

import Link from "next/link";
import { EmptyState } from "./empty-state";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/lib/products";
import { useCatalog } from "../catalog-provider";
import { useWishlist } from "@/lib/wishlist";

export function WishlistGrid({ showGuestNote = false }: { showGuestNote?: boolean }) {
  const { items, ready, signedIn } = useWishlist();
  const { getProduct } = useCatalog();
  const products = items.map(getProduct).filter((p): p is Product => !!p);

  if (!ready) return <div className="h-40 animate-pulse rounded-xl bg-blush-soft" />;

  const guestNote = showGuestNote && !signedIn && (
    <p className="rounded-lg border border-line bg-blush-soft px-4 py-3 text-[13px] text-ink-soft">
      Your wishlist is saved in this browser.{" "}
      <Link href="/sign-in?next=/wishlist" className="font-medium text-ink underline underline-offset-4 hover:text-berry">
        Sign in
      </Link>{" "}
      to keep it on every device.
    </p>
  );

  if (products.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        {guestNote}
        <EmptyState title="Your wishlist is empty" text="Tap the heart on any product to save it here." href="/shop" cta="Browse the collection" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {guestNote}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} className="rounded-xl border border-line" />
        ))}
      </div>
    </div>
  );
}
