"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { AddAllButton, WishlistEmpty, useWishlistProducts } from "@/components/wishlist-view";

/** The wishlist tab in My Account. */
export function WishlistGrid() {
  const { ready, products, buyable, picks, addAll } = useWishlistProducts();

  if (!ready) {
    return (
      <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-blush-soft" />
        ))}
      </div>
    );
  }

  if (products.length === 0) return <WishlistEmpty picks={picks} compact />;

  const away = products.length - buyable.length;
  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-mint text-berry-deep">
            <Heart className="h-5 w-5 fill-current" aria-hidden />
          </span>
          <div>
            <h2 className="text-[17px] font-medium text-ink md:text-[19px]">
              {products.length} saved {products.length === 1 ? "product" : "products"}
            </h2>
            <p className="text-[13px] text-ink-soft">
              {buyable.length > 0 ? `${buyable.length} ready to order` : "None available to order right now"}
              {away > 0 && buyable.length > 0 && ` · ${away} unavailable`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
          <Link href="/shop" className="inline-flex h-11 items-center justify-center rounded-pill border border-line bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink md:h-12 md:px-6">
            Keep shopping
          </Link>
          {buyable.length > 0 && <AddAllButton count={buyable.length} onClick={addAll} />}
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-3 md:gap-5 lg:grid-cols-3">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} className="rounded-2xl border border-line" />
        ))}
      </div>
    </div>
  );
}
