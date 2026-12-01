import Image from "next/image";
import Link from "next/link";
import { goalLabel, type Product } from "@/lib/products";
import { formatPrice } from "@/lib/store-config";
import { QuickAdd } from "./add-to-cart";

export function ProductCard({ product: p, priority }: { product: Product; priority?: boolean }) {
  return (
    <article className="group flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-card bg-blush">
        <Link href={`/products/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          <Image
            src={p.images.card}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 90vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>
        <span className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3">
          <QuickAdd slug={p.slug} name={p.name} />
        </span>
      </div>
      <div className="flex flex-col gap-1 px-1">
        <span className="text-[10px] font-semibold tracking-[0.14em] text-rose sm:text-[11px]">
          {goalLabel(p.goal).toUpperCase()} · {p.format.toUpperCase()}
        </span>
        <Link href={`/products/${p.slug}`} className="font-display text-base font-semibold leading-snug text-wine hover:text-berry sm:text-xl">
          {p.name}
        </Link>
        <span className="hidden text-sm text-muted sm:block">{p.tagline}</span>
        <span className="mt-1 text-[13px] font-semibold text-ink sm:text-[15px]">{formatPrice(p.price)}</span>
      </div>
    </article>
  );
}
