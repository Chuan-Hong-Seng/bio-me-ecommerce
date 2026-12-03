"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { showToast } from "@/lib/cart";
import { toggleWishlist, useWishlist } from "@/lib/wishlist";

/** Heart toggle. Works signed out too (saved in this browser). */
export function WishlistButton({ slug, name, variant = "icon" }: { slug: string; name: string; variant?: "icon" | "full" }) {
  const { items, ready } = useWishlist();
  const [busy, setBusy] = useState(false);
  const saved = items.includes(slug);

  const onClick = async () => {
    if (!ready || busy) return;
    setBusy(true);
    try {
      const added = await toggleWishlist(slug);
      showToast(added ? `${name} saved to your wishlist` : `${name} removed from your wishlist`, added ? "/wishlist" : undefined);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Could not update your wishlist.");
    } finally {
      setBusy(false);
    }
  };

  const label = saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`;

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={label}
        className="press flex h-12 items-center justify-center gap-2 rounded-pill border border-line bg-white px-5 text-sm font-medium text-ink hover:border-wine/30"
      >
        <Heart className={`h-[18px] w-[18px] ${saved ? "fill-berry text-berry" : ""}`} strokeWidth={1.8} aria-hidden />
        {saved ? "Saved" : "Save to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      className="press flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-card backdrop-blur hover:text-berry sm:h-10 sm:w-10"
    >
      <Heart className={`h-[18px] w-[18px] ${saved ? "fill-berry text-berry" : ""}`} strokeWidth={1.8} aria-hidden />
    </button>
  );
}
