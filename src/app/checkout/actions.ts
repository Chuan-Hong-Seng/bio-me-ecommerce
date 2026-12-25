"use server";

import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { createOrderAndSession, priceCart, type CartLine } from "@/lib/checkout";
import { getPool } from "@/lib/db";
import { normalizePhone, phoneCountry } from "@/lib/phone";
import { normalizeUnit } from "@/lib/sg-address";

export type CheckoutState = { error?: string; url?: string };

const text = (f: FormData, key: string, max: number) => String(f.get(key) ?? "").trim().slice(0, max);

/** Validates the delivery form, re-prices the cart and returns the Stripe Checkout URL. */
export async function startCheckout(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  // Signed in, or a guest who gives an email for the receipt.
  const session = await getSession();
  const email = session ? session.user.email : text(form, "email", 120).toLowerCase();
  if (!session && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: "Enter your email so we can send your receipt." };

  const country = phoneCountry(text(form, "phoneCountry", 2));
  const phone = normalizePhone(text(form, "phone", 30), country.code);
  // Address 2 is free text (unit, floor, building); "05-67" style units are tidied to "#05-67".
  const rawUnit = text(form, "unit", 100);
  const unit = normalizeUnit(rawUnit) || rawUnit;
  const title = ["Mr", "Mrs", "Ms"].includes(text(form, "title", 4)) ? text(form, "title", 4) : "";
  const firstName = text(form, "firstName", 60);
  const lastName = text(form, "lastName", 60);
  const shipping = {
    title,
    name: [firstName, lastName].filter(Boolean).join(" "),
    phone: phone ?? "",
    address: text(form, "address", 200),
    unit,
    postalCode: text(form, "postalCode", 10),
  };
  if (!firstName) return { error: "Enter the first name for delivery." };
  if (!phone) return { error: `Enter a ${country.name} phone number: ${country.rule}.` };
  if (!/^\d{6}$/.test(shipping.postalCode)) return { error: "Singapore postal codes have 6 digits." };
  if (shipping.address.length < 5) return { error: "Enter your block and street." };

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

  if (!session) {
    // Guests can't be rate-limited by account, so cap unpaid orders per email.
    const { rows } = await getPool().query(
      "SELECT count(*)::int AS n FROM customer_order WHERE lower(guest_email) = $1 AND payment_status = 'unpaid' AND created_at > now() - interval '1 hour'",
      [email],
    );
    if (rows[0].n >= 5) return { error: "Too many unfinished orders for this email. Please wait a little, or sign in." };
  }

  // Remember the address for next time.
  if (session && form.get("save") === "on") {
    await getPool().query(`UPDATE "user" SET phone = $2, address = $3, unit = $4, "postalCode" = $5, "updatedAt" = now() WHERE id = $1`, [
      session.user.id,
      shipping.phone,
      shipping.address,
      shipping.unit,
      shipping.postalCode,
    ]);
  }

  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  try {
    const { url } = await createOrderAndSession({ id: session?.user.id ?? null, email }, priced, shipping, origin);
    return { url };
  } catch (e) {
    console.error("checkout failed", e);
    return { error: "We couldn't start the payment. Please try again in a moment." };
  }
}
