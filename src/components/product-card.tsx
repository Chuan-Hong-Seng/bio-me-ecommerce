import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { accentClass, productTag, tintClass, type Product } from "@/lib/products";
import { formatPrice } from "@/lib/store-config";
import { QuickAdd } from "./add-to-cart";

/** Tinted product tile: outline tag top-left, collection badge top-right. */
export function ProductCard({ product: p, priority, className = "" }: { product: Product; priority?: boolean; className?: string }) {
  return (
    <article className={`group flex flex-col overflow-hidden bg-white ${className}`}>
      <div className={`relative aspect-[4/5] overflow-hidden ${tintClass[p.accent]}`}>
        <Link href={`/products/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          <Image
            src={p.images.card}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1280px) 320px, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>
        <span className="absolute left-2.5 top-2.5 max-w-[60%] truncate rounded-lg border-2 border-wine/80 bg-white px-2 py-1 font-display text-[10px] font-bold tracking-[0.06em] text-wine sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs">
          {productTag[p.slug].toUpperCase()}
        </span>
        <span
          className={`absolute right-2.5 top-2.5 rounded-lg px-2 py-1 font-display text-[10px] font-extrabold tracking-[0.06em] text-white sm:right-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-xs ${accentClass[p.accent]}`}
        >
          NO. {p.collectionNo}
        </span>
        <span className="absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4">
          <QuickAdd slug={p.slug} name={p.name} />
        </span>
        <Link
          href={`/products/${p.slug}`}
          tabIndex={-1}
          aria-hidden
          className="absolute bottom-4 left-4 hidden h-11 w-11 items-center justify-center rounded-full bg-wine text-white opacity-0 transition-opacity group-hover:opacity-100 md:flex"
        >
          <ArrowRight className="h-5 w-5" />
        </Link>
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t-2 border-wine/10 px-3 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-4">
        <span className="font-display text-[11px] font-bold tracking-[0.1em] text-muted sm:text-[13px]">BIOME · {p.format.toUpperCase()}</span>
        <Link href={`/products/${p.slug}`} className="font-display text-[15px] font-bold leading-snug text-ink hover:text-berry sm:text-xl">
          {p.name}
        </Link>
        <span className="mt-auto pt-1.5 font-display text-sm font-bold text-berry sm:text-lg">{formatPrice(p.price)}</span>
      </div>
    </article>
  );
}
