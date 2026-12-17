import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Home } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** Shop-by-goal links and a few products, so a dead link still leads somewhere useful. */
async function Suggestions() {
  const { products, goals } = await getCatalog();
  const picks = products.filter((p) => p.inStock).slice(0, 4);
  return (
    <>
      {goals.length > 0 && (
        <nav aria-label="Shop by goal" className="flex flex-wrap justify-center gap-2.5">
          {goals.map((g) => (
            <Link
              key={g.id}
              href={`/shop?goal=${g.id}`}
              className="inline-flex h-11 items-center rounded-pill border border-line bg-white px-5 text-[13px] font-semibold tracking-[0.04em] text-ink transition-colors hover:border-ink"
            >
              {g.label}
            </Link>
          ))}
        </nav>
      )}
      {picks.length > 0 && (
        <section className="flex w-full flex-col gap-6 pt-6">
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
    </>
  );
}

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center gap-8 px-4 pt-14 pb-24 text-center sm:px-6 md:pt-24">
      <div className="flex flex-col items-center gap-4">
        <p aria-hidden className="text-[96px] leading-none font-medium tracking-[-0.04em] text-berry/15 select-none md:text-[160px]">
          404
        </p>
        <h1 className="-mt-6 text-[28px] font-medium tracking-[-0.02em] text-ink md:-mt-10 md:text-[44px]">This page wandered off</h1>
        <p className="max-w-[460px] text-[15px] leading-relaxed text-muted">
          The link may be old, or the product is no longer available. Try one of our goals below, or head back to the shop.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="press inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-7 font-semibold text-white transition-colors hover:bg-berry-deep">
          Shop the range
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href="/" className="inline-flex h-12 items-center gap-2 rounded-pill border border-line bg-white px-6 font-semibold text-ink transition-colors hover:border-ink">
          <Home className="h-4 w-4" aria-hidden />
          Home
        </Link>
      </div>
      <Suspense fallback={<div className="h-11" />}>
        <Suggestions />
      </Suspense>
    </main>
  );
}
