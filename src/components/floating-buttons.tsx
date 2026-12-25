"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, ShoppingCart } from "lucide-react";
import { useCartCount } from "@/lib/cart";
import { store } from "@/lib/store-config";

/** Cart bubble bottom-left and WhatsApp chat bottom-right. */
export function FloatingButtons() {
  const count = useCartCount();
  const pathname = usePathname();

  return (
    <>
      {pathname !== "/cart" && (
        <Link
          href="/cart"
          aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}
          className="press fixed bottom-5 left-5 z-40 max-md:[html[data-sticky-buy]_&]:bottom-24 flex h-16 w-16 items-center justify-center rounded-full bg-berry text-white shadow-lift hover:bg-berry-deep md:h-[72px] md:w-[72px]"
        >
          <ShoppingCart className="h-7 w-7" strokeWidth={2.2} aria-hidden />
          <span className="absolute -right-1 -top-1 flex h-7 min-w-7 items-center justify-center rounded-full border border-white bg-sun px-1 text-sm font-bold text-wine">
            {count}
          </span>
        </Link>
      )}
      {store.whatsapp && (
        <a
          href={`https://wa.me/${store.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="press fixed bottom-5 right-5 z-40 max-md:[html[data-sticky-buy]_&]:bottom-24 flex h-14 items-center gap-2 rounded-pill bg-whatsapp pl-3 pr-5 font-semibold text-white shadow-lift"
        >
          <MessageCircle className="h-6 w-6" aria-hidden />
          <span className="hidden sm:inline">Chat with us</span>
        </a>
      )}
    </>
  );
}
