/** Delivery pricing set in Admin → Delivery. Safe to import from client components. */
import { deliveryCountries } from "./countries";

/** What one country pays for delivery. */
export type CountryRate = {
  /** Flat fee in SGD for every order. */
  fee: number;
  /** Orders at or above this amount (after discounts) ship free. Null turns free delivery off. */
  freeOver: number | null;
  /** How long delivery takes, e.g. "1–3 working days". Empty when not set. */
  eta: string;
};

export type DeliverySettings = CountryRate & {
  /**
   * Countries outside Singapore that we ship to, keyed by country code ("MY").
   * A country missing here is not offered at checkout.
   */
  overseas: Record<string, CountryRate>;
};

/** Used until the settings table exists, and if it can't be read. Singapore only. */
export const defaultDelivery: DeliverySettings = { fee: 4, freeOver: null, eta: "", overseas: {} };

/** Countries other than Singapore that Admin can turn on. */
export const overseasCountries = deliveryCountries.filter((c) => c.code !== "SG");

/** The rate for a country, or null when we don't deliver there. */
export function rateFor(d: DeliverySettings, code: string): CountryRate | null {
  if (code === "SG") return { fee: d.fee, freeOver: d.freeOver, eta: d.eta };
  return d.overseas[code] ?? null;
}

/** Countries offered at checkout: Singapore first, then the overseas ones turned on, in list order. */
export function shippingCountries(d: DeliverySettings) {
  return deliveryCountries.filter((c) => c.code === "SG" || d.overseas[c.code]);
}

/** Delivery fee for an order total after discounts. */
export function deliveryFor(amount: number, d: Pick<CountryRate, "fee" | "freeOver">) {
  return d.freeOver !== null && amount >= d.freeOver ? 0 : d.fee;
}

/** Short line for banners and trust strips, e.g. "Singapore delivery · S$4.00" or "Free delivery over S$60.00". */
export function deliveryLine(d: Pick<CountryRate, "fee" | "freeOver">, format: (v: number) => string) {
  if (d.fee === 0) return "Free Singapore delivery";
  return d.freeOver !== null ? `Free delivery over ${format(d.freeOver)}` : `Singapore delivery · ${format(d.fee)}`;
}

/** Checkout heading note, e.g. "S$4.00 delivery" or "Free delivery over S$60.00". */
export function checkoutDeliveryNote(d: Pick<CountryRate, "fee" | "freeOver">, format: (v: number) => string) {
  if (d.fee === 0) return "Free delivery";
  return d.freeOver !== null ? `Free delivery over ${format(d.freeOver)}` : `${format(d.fee)} delivery`;
}
