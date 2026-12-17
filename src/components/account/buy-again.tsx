"use client";

import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { cartActions, showToast } from "@/lib/cart";

/** Adds an old order's products that are still on sale back to the cart. */
export function BuyAgain({ items }: { items: { slug: string; quantity: number }[] }) {
  const router = useRouter();
  if (items.length === 0) return null;
  return (
    <button
      type="button"
      onClick={() => {
        for (const i of items) cartActions.add(i.slug, i.quantity);
        showToast(items.length === 1 ? "Added to your cart" : `${items.length} products added to your cart`, "/cart");
        router.push("/cart");
      }}
      className="press inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-berry px-6 text-[13px] font-semibold text-white transition-colors hover:bg-berry-deep"
    >
      <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden />
      Buy again
    </button>
  );
}
