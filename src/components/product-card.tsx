"use client";

import Image from "next/image";
import Link from "next/link";
import { accentClass, tintClass, type Product } from "@/lib/products";
import { getSale } from "@/lib/promotions";
import { QuickAdd } from "./add-to-cart";
import { useSaleToday } from "./catalog-provider";
import { PriceTag } from "./price-tag";
import { WishlistButton } from "./wishlist-button";

/** Tinted product tile: outline tag top-left, sale or collection badge top-right. */
export function ProductCard({ product: p, priority, className = "" }: { product: Product; priority?: boolean; className?: string }) {
  const sale = getSale(p, useSaleToday());
  return (
    <article className={`group flex flex-col overflow-hidden bg-white ${className}`}>
      <div className={`relative aspect-square overflow-hidden ${tintClass[p.accent]}`}>
        <Link href={`/products/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          {/* Blurred copy fills the edges when the photo isn't square, so the tile always looks full. */}
          <Image src={p.images.card} alt="" fill sizes="64px" aria-hidden className="scale-125 object-cover blur-2xl" />
          <Image
            src={p.images.card}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1280px) 320px, (min-width: 768px) 33vw, 50vw"
            className="object-contain transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>
        <span className="max-sm:in-[.shop-grid]:hidden absolute left-2.5 top-2.5 max-w-[60%] truncate rounded-pill border border-wine/15 bg-white/90 px-2.5 py-1 font-display text-[10px] font-medium tracking-[0.12em] text-wine backdrop-blur sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
          {p.tag.toUpperCase()}
        </span>
        <span
          className={`absolute right-2.5 top-2.5 rounded-lg px-2 py-1 font-display text-[10px] font-medium tracking-[0.1em] sm:right-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs ${
            sale ? "border border-wine/15 bg-sun text-wine" : `text-white ${accentClass[p.accent]}`
          }`}
        >
          {sale ? `SAVE ${sale.percentOff}%` : `NO. ${p.collectionNo}`}
        </span>
        <span className="absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4">
          <QuickAdd slug={p.slug} name={p.name} />
        </span>
        <span className="absolute bottom-2.5 left-2.5 sm:bottom-4 sm:left-4">
          <WishlistButton slug={p.slug} name={p.name} />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t border-wine/10 px-3 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-4">
        <span className="font-display text-[10px] font-medium tracking-[0.18em] text-muted sm:text-xs">BIOME · {p.format.toUpperCase()}</span>
        <Link href={`/products/${p.slug}`} className="font-serif text-base font-medium leading-snug text-ink hover:text-berry sm:text-lg">
          {p.name}
        </Link>
        <span className="mt-auto pt-1.5">
          <PriceTag product={p} />
        </span>
      </div>
    </article>
  );
}
