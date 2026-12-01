/** Store-wide settings. Prices and payment details arrive later (see MVP scope). */
export const store = {
  name: "BioMe",
  wordmarkSub: "wellness",
  tagline: "Better Bio. Better Me.",
  /** Set once prices are confirmed (e.g. "MMK" or "SGD"). */
  currency: "MMK",
  /** MVP launch: manual payment and cash on delivery; gateway follows. */
  paymentMethods: ["Mobile wallet QR", "Bank transfer", "Cash on delivery"],
  trustLine: "Premium quality · USA formulation",
};

export function formatPrice(value: number | null) {
  if (value === null) return "Price coming soon";
  return `${value.toLocaleString("en-US")} ${store.currency}`;
}
