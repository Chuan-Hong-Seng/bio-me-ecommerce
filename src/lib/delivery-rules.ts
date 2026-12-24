/** Delivery pricing set in Admin → Delivery. Safe to import from client components. */
export type DeliverySettings = {
  /** Flat fee in SGD for every order. */
  fee: number;
  /** Orders at or above this amount (after discounts) ship free. Null turns free delivery off. */
  freeOver: number | null;
};

/** Used until the settings table exists, and if it can't be read. */
export const defaultDelivery: DeliverySettings = { fee: 4, freeOver: null };

/** Delivery fee for an order total after discounts. */
export function deliveryFor(amount: number, d: DeliverySettings) {
  return d.freeOver !== null && amount >= d.freeOver ? 0 : d.fee;
}

/** Short line for banners and trust strips, e.g. "Singapore delivery · S$4.00" or "Free delivery over S$60.00". */
export function deliveryLine(d: DeliverySettings, format: (v: number) => string) {
  if (d.fee === 0) return "Free Singapore delivery";
  return d.freeOver !== null ? `Free delivery over ${format(d.freeOver)}` : `Singapore delivery · ${format(d.fee)}`;
}

/** Checkout heading note, e.g. "S$4.00 delivery · Singapore only". Says "Singapore" once. */
export function checkoutDeliveryNote(d: DeliverySettings, format: (v: number) => string) {
  if (d.fee === 0) return "Free delivery · Singapore only";
  const price = d.freeOver !== null ? `Free delivery over ${format(d.freeOver)}` : `${format(d.fee)} delivery`;
  return `${price} · Singapore only`;
}
