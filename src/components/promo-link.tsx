"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { lookupPromoCode } from "@/app/cart/actions";
import { setPromoCode, showToast } from "@/lib/cart";
import { checkCode, codeValueLabel, todaySG } from "@/lib/promotions";

/** Applies `?promo=CODE` from a shared link (e.g. a Facebook post), then drops it from the address bar. */
export function PromoLink() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const code = searchParams.get("promo");

  useEffect(() => {
    if (!code) return;
    const rest = new URLSearchParams(searchParams.toString());
    rest.delete("promo");
    const query = rest.toString();
    window.history.replaceState(null, "", `${pathname}${query ? `?${query}` : ""}${window.location.hash}`);

    // Clearing the query re-runs this effect with no code, so the lookup must not be cancelled on cleanup.
    lookupPromoCode(code).then((found) => {
      // Minimum spend is checked again in the cart once there is a subtotal.
      const r = found.ok ? checkCode(found.promo, null, todaySG()) : found;
      if (!r.ok) {
        showToast(r.error);
        return;
      }
      setPromoCode(JSON.stringify(r.promo));
      showToast(`${r.promo.code} applied · ${codeValueLabel(r.promo)} at checkout`, "/cart");
    });
  }, [code, pathname, searchParams]);

  return null;
}
