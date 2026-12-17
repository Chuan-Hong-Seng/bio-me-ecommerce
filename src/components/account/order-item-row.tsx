import Link from "next/link";
import { Package } from "lucide-react";
import type { Order } from "@/lib/account-data";
import { formatPrice } from "@/lib/store-config";

/** One product line of an order: photo, name, quantity and line total. */
export function OrderItemRow({ item: i, size = "md" }: { item: Order["items"][number]; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-20 w-20" : "h-16 w-16";
  const photo = (
    <span className={`relative flex ${box} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line-soft bg-blush-soft`}>
      {i.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- product photos can live on any host
        <img src={i.image} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Package className="h-5 w-5 text-faint" strokeWidth={1.6} aria-hidden />
      )}
    </span>
  );
  // A product deleted or hidden since the order keeps its name and price, without a link.
  return (
    <li className="flex items-center gap-4 py-3.5">
      {i.available ? (
        <Link href={`/products/${i.slug}`} aria-label={i.name} tabIndex={-1} className="transition-opacity hover:opacity-80">
          {photo}
        </Link>
      ) : (
        photo
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {i.available ? (
          <Link href={`/products/${i.slug}`} className="truncate font-medium text-ink hover:underline">
            {i.name}
          </Link>
        ) : (
          <span className="truncate font-medium text-ink">{i.name}</span>
        )}
        <span className="text-xs text-muted">
          Qty {i.quantity} · {formatPrice(i.unitPrice)} each
        </span>
      </span>
      <span className="shrink-0 text-ink-soft">{formatPrice(i.unitPrice * i.quantity)}</span>
    </li>
  );
}
