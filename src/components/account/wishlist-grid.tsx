"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { getProduct, type Product } from "@/lib/products";
import { useWishlist } from "@/lib/wishlist";

export function WishlistGrid({ showGuestNote = false }: { showGuestNote?: boolean }) {
  const { items, ready, signedIn } = useWishlist();
  const products = items.map(getProduct).filter((p): p is Product => !!p);

  if (!ready) return <div className="h-40 animate-pulse rounded-[20px] bg-blush-soft" />;

  const guestNote = showGuestNote && !signedIn && (
    <p className="rounded-xl border border-line bg-blush-soft px-4 py-3 text-sm text-ink-soft">
      Your wishlist is saved in this browser.{" "}
      <Link href="/sign-in?next=/wishlist" className="font-medium text-ink underline underline-offset-4 hover:text-berry">
        Sign in
      </Link>{" "}
      to keep it on every device.
    </p>
  );

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-[20px] border border-line bg-white p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush text-berry">
          <Heart className="h-5 w-5" strokeWidth={1.7} aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-serif text-xl font-medium text-ink">Your wishlist is empty</p>
          <p className="text-ink-soft">Tap the heart on any product to save it here.</p>
        </div>
        <Link href="/shop" className="text-sm font-medium text-ink underline underline-offset-4 hover:text-berry">
          Browse the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {guestNote}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} className="rounded-[20px] border border-line" />
        ))}
      </div>
    </div>
  );
}
