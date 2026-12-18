"use client";

import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import { ProductCard } from "@/components/product-card";
import { cartActions, showToast } from "@/lib/cart";
import type { Product } from "@/lib/products";
import { useWishlist } from "@/lib/wishlist";

function GuestNote() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 sm:gap-4 sm:p-5">
      <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint text-berry-deep sm:flex">
        <Heart className="h-5 w-5" strokeWidth={1.8} aria-hidden />
      </span>
      <p className="flex-1 text-[13px] leading-relaxed text-ink-soft sm:text-sm">
        <span className="block font-semibold text-ink">Saved in this browser only</span>
        Sign in to keep your wishlist on every device.
      </p>
      <Link
        href="/sign-in?next=/wishlist"
        className="inline-flex h-10 shrink-0 items-center justify-center rounded-pill border border-ink px-4 text-[13px] sm:px-5 font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
      >
        Sign in
      </Link>
    </div>
  );
}

/** Saved products, what can go in the cart now, and a few suggestions for an empty list. */
export function useWishlistProducts() {
  const { items, ready, signedIn } = useWishlist();
  const { products: all, getProduct } = useCatalog();
  const products = items.map(getProduct).filter((p): p is Product => !!p);
  const buyable = products.filter((p) => p.inStock && p.price != null);
  const picks = all.filter((p) => p.inStock && !items.includes(p.slug)).slice(0, 4);
  const addAll = () => {
    for (const p of buyable) cartActions.add(p.slug, 1);
    showToast(buyable.length === 1 ? "Added to your cart" : `${buyable.length} products added to your cart`, "/cart");
  };
  return { ready, signedIn, products, buyable, picks, addAll };
}

export function AddAllButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-6 text-[13px] font-semibold text-white transition-colors hover:bg-berry-deep">
      <ShoppingBag className="h-4 w-4" strokeWidth={2} aria-hidden />
      Add all to cart{count > 1 && ` (${count})`}
    </button>
  );
}

export function WishlistEmpty({ picks, compact = false }: { picks: Product[]; compact?: boolean }) {
  const { goals } = useCatalog();
  return (
    <div className={`flex flex-col ${compact ? "gap-10" : "gap-12"}`}>
      <div className={`flex flex-col items-center gap-5 rounded-3xl bg-[linear-gradient(180deg,var(--color-blush-soft),transparent)] px-6 text-center ${compact ? "py-12" : "py-14 md:py-20"}`}>
        <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-mint/50">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-berry shadow-[0_4px_16px_rgb(0_0_0/0.06)]">
            <Heart className="h-7 w-7" strokeWidth={1.7} aria-hidden />
          </span>
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="text-[24px] font-medium tracking-[-0.01em] text-ink md:text-[30px]">Nothing saved yet</h2>
          <p className="mx-auto max-w-[420px] text-[15px] leading-relaxed text-ink-soft">Tap the heart on any product and it will wait for you here.</p>
        </div>
        <Link href="/shop" className="press inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-7 font-semibold text-white transition-colors hover:bg-berry-deep">
          Shop the range
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        {goals.length > 0 && (
          <nav aria-label="Shop by goal" className="flex flex-wrap justify-center gap-2 pt-2">
            {goals.map((g) => (
              <Link
                key={g.id}
                href={`/shop?goal=${g.id}`}
                className="inline-flex h-10 items-center rounded-pill border border-line bg-white px-4 text-[13px] font-semibold tracking-[0.03em] text-ink transition-colors hover:border-ink"
              >
                {g.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
      {picks.length > 0 && (
        <section className="flex flex-col gap-6">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-[22px] font-medium tracking-[-0.01em] text-ink md:text-[28px]">You might like</h2>
            <Link href="/shop" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink hover:underline">
              Shop all
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
            {picks.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** The public wishlist page: guests keep it in this browser, customers in their account. */
export function WishlistView() {
  const { ready, signedIn, products, buyable, picks, addAll } = useWishlistProducts();

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 pt-6 pb-16 md:gap-8 md:px-6 md:pt-12 md:pb-24">
      <header className="flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between md:pb-8">
        <div className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Saved for later</p>
          <div className="flex items-center gap-3">
            <h1 className="text-[32px] font-medium tracking-[-0.02em] text-ink md:text-[44px]">Wishlist</h1>
            {ready && products.length > 0 && (
              <span className="inline-flex h-7 items-center gap-1 rounded-pill bg-mint px-3 text-[13px] font-semibold text-berry-deep">
                <Heart className="h-3.5 w-3.5 fill-current" aria-hidden />
                {products.length}
              </span>
            )}
          </div>
          <p className="text-ink-soft">{products.length > 0 ? "Everything you’ve hearted, in one place." : "Products you save will show up here."}</p>
        </div>
        {ready && products.length > 0 && (
          <div className="flex flex-wrap gap-2.5">
            <Link href="/shop" className="inline-flex h-12 items-center rounded-pill border border-line bg-white px-6 text-[13px] font-semibold text-ink transition-colors hover:border-ink">
              Keep shopping
            </Link>
            {buyable.length > 0 && <AddAllButton count={buyable.length} onClick={addAll} />}
          </div>
        )}
      </header>

      {!ready ? (
        <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-blush-soft" />
          ))}
        </div>
      ) : (
        <>
          {!signedIn && <GuestNote />}
          {products.length === 0 ? (
            <WishlistEmpty picks={picks} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.slug} product={p} className="rounded-2xl border border-line" />
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
