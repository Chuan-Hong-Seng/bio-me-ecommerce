"use client";

import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { useCatalog } from "@/components/catalog-provider";
import { ProductCard } from "@/components/product-card";
import { ProductRow } from "@/components/product-row";
import { cartActions, showToast } from "@/lib/cart";
import type { Product } from "@/lib/products";
import { useWishlist } from "@/lib/wishlist";

function GuestNote() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-3 sm:gap-4 sm:p-5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint text-berry-deep sm:h-11 sm:w-11">
        <Heart className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.8} aria-hidden />
      </span>
      <p className="min-w-0 flex-1 text-[12px] leading-snug text-ink-soft sm:text-sm sm:leading-relaxed">
        <span className="block font-semibold text-ink">Saved in this browser only</span>
        Sign in to keep it on every device.
      </p>
      <Link
        href="/sign-in?next=/wishlist"
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-pill border border-ink px-3.5 text-[12px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white sm:h-10 sm:px-5 sm:text-[13px]"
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
  const picks = all.filter((p) => p.inStock && !items.includes(p.slug)).slice(0, 6);
  const addAll = () => {
    for (const p of buyable) cartActions.add(p.slug, 1);
    showToast(buyable.length === 1 ? "Added to your cart" : `${buyable.length} products added to your cart`, "/cart");
  };
  return { ready, signedIn, products, buyable, picks, addAll };
}

export function AddAllButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-berry px-4 text-[13px] font-semibold text-white transition-colors hover:bg-berry-deep md:h-12 md:px-6">
      <ShoppingBag className="h-4 w-4" strokeWidth={2} aria-hidden />
      Add all to cart{count > 1 && ` (${count})`}
    </button>
  );
}

export function WishlistEmpty({ picks, compact = false }: { picks: Product[]; compact?: boolean }) {
  const { goals } = useCatalog();
  return (
    <div className={`flex flex-col ${compact ? "gap-6" : "gap-6 md:gap-8"}`}>
      <section className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 shadow-card sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush text-berry">
          <Heart className="size-5" strokeWidth={1.7} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-medium tracking-tight text-ink md:text-[22px]">Nothing saved yet</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">Tap the heart on a product and it will wait here.</p>
          {goals.length > 0 && (
            <nav aria-label="Shop by goal" className="mt-3 flex flex-wrap gap-1.5">
              {goals.map((g) => (
                <Link
                  key={g.id}
                  href={`/shop?goal=${g.id}`}
                  className="press inline-flex h-8 items-center rounded-pill border border-line bg-paper px-3 text-[12px] font-medium text-ink-soft hover:border-berry hover:text-berry"
                >
                  {g.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <Link href="/shop" className="press inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-pill bg-berry px-5 text-sm font-semibold text-white hover:bg-berry-deep sm:w-auto">
          Shop the range
          <ArrowRight className="size-4 shrink-0" aria-hidden />
        </Link>
      </section>
      {picks.length > 0 && (
        <section className="flex min-w-0 flex-col gap-4">
          <div className="flex items-end justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-[22px] font-medium tracking-tight text-ink md:text-[28px]">You might like</h2>
              <p className="text-sm text-muted">Swipe to see more, then tap the heart to save.</p>
            </div>
            <Link href="/shop" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-ink underline decoration-line decoration-2 underline-offset-[6px] hover:text-berry hover:decoration-berry">
              Shop all
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ProductRow products={picks} />
        </section>
      )}
    </div>
  );
}

/** The public wishlist page: guests keep it in this browser, customers in their account. */
export function WishlistView() {
  const { ready, signedIn, products, buyable, picks, addAll } = useWishlistProducts();

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-1 flex-col gap-4 px-4 pt-5 pb-28 md:gap-8 md:px-6 md:pt-12 md:pb-24">
      <header className="flex flex-col gap-3 border-b border-line pb-4 md:flex-row md:items-end md:justify-between md:gap-5 md:pb-8">
        <div className="flex flex-col gap-1.5 md:gap-2">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Saved for later</p>
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-medium tracking-[-0.02em] text-ink md:text-[44px]">Wishlist</h1>
            {ready && products.length > 0 && (
              <span className="inline-flex h-7 items-center gap-1 rounded-pill bg-mint px-3 text-[13px] font-semibold text-berry-deep">
                <Heart className="h-3.5 w-3.5 fill-current" aria-hidden />
                {products.length}
              </span>
            )}
          </div>
          <p className="text-sm text-ink-soft md:text-base">{products.length > 0 ? "Everything you’ve hearted, in one place." : "Products you save will show up here."}</p>
        </div>
        {ready && products.length > 0 && (
          <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-2.5">
            <Link href="/shop" className="inline-flex h-11 items-center justify-center rounded-pill border border-line bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink md:h-12 md:px-6">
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
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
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
