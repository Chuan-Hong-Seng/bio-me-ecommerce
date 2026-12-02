"use client";

import { useRef } from "react";
import { ChevronRight } from "lucide-react";
import type { Product } from "@/lib/products";
import { ProductCard } from "./product-card";

/** Joined row of product tiles inside one rounded frame, scrolls sideways. */
export function ProductRow({ products }: { products: Product[] }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="relative">
      <div
        ref={ref}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[28px] border-2 border-wine/15 bg-white [&>*]:w-[68%] [&>*]:shrink-0 [&>*]:snap-start [&>*:not(:first-child)]:border-l-2 [&>*:not(:first-child)]:border-wine/10 sm:[&>*]:w-[42%] lg:[&>*]:w-1/4"
      >
        {products.map((p, i) => (
          <ProductCard key={p.slug} product={p} priority={i < 4} />
        ))}
      </div>
      <button
        type="button"
        aria-label="Scroll products"
        onClick={() => ref.current?.scrollBy({ left: ref.current.clientWidth * 0.75, behavior: "smooth" })}
        className="press absolute -right-2 top-[38%] hidden h-14 w-10 items-center justify-center rounded-l-xl border-2 border-r-0 border-wine/15 bg-white text-wine shadow-card md:flex"
      >
        <ChevronRight className="h-5 w-5" aria-hidden />
      </button>
    </div>
  );
}
