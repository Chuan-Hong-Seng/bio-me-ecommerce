"use server";

import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { createOrderAndSession, priceCart, type CartLine } from "@/lib/checkout";
import { getPool } from "@/lib/db";

export type CheckoutState = { error?: string; url?: string };

const text = (f: FormData, key: string, max: number) => String(f.get(key) ?? "").trim().slice(0, max);

/** Validates the delivery form, re-prices the cart and returns the Stripe Checkout URL. */
export async function startCheckout(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const session = await getSession();
  if (!session) return { error: "Please sign in to check out." };

  const shipping = {
    name: text(form, "name", 80),
    phone: text(form, "phone", 30),
    address: text(form, "address", 200),
    postalCode: text(form, "postalCode", 10),
  };
  if (!shipping.name) return { error: "Enter the name for delivery." };
  if (!/^\+?[\d\s-]{8,15}$/.test(shipping.phone)) return { error: "Enter a phone number we can call, e.g. +65 9123 4567." };
  if (shipping.address.length < 5) return { error: "Enter your delivery address." };
  if (!/^\d{6}$/.test(shipping.postalCode)) return { error: "Singapore postal codes have 6 digits." };

  let lines: CartLine[];
  try {
    const raw = JSON.parse(text(form, "cart", 5000)) as Record<string, unknown>;
    lines = Object.entries(raw)
      .filter(([slug, qty]) => /^[a-z0-9-]{1,80}$/.test(slug) && typeof qty === "number" && qty > 0)
      .slice(0, 30)
      .map(([slug, qty]) => ({ slug, qty: qty as number }));
  } catch {
    return { error: "We couldn't read your cart. Please go back to the cart and try again." };
  }

  const priced = await priceCart(lines, text(form, "promo", 40));
  if ("error" in priced) return { error: priced.error };

  // Remember the address for next time.
  if (form.get("save") === "on") {
    await getPool().query(`UPDATE "user" SET phone = $2, address = $3, "postalCode" = $4, "updatedAt" = now() WHERE id = $1`, [
      session.user.id,
      shipping.phone,
      shipping.address,
      shipping.postalCode,
    ]);
  }

  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  try {
    const { url } = await createOrderAndSession({ id: session.user.id, email: session.user.email }, priced, shipping, origin);
    return { url };
  } catch (e) {
    console.error("checkout failed", e);
    return { error: "We couldn't start the payment. Please try again in a moment." };
  }
}
