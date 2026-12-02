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
  /** WhatsApp number in international format without "+", e.g. "6591234567". Empty hides the chat button. */
  whatsapp: "",
};

/** Promo strip at the very top of every page. */
export const promo = {
  eyebrow: "BIOME DAILY COLLECTION",
  title: "Better Bio. Better Me.",
  sub: "ZERO SUGAR · VEGAN · GELATIN FREE GUMMIES",
  cta: { label: "Shop the range", href: "/shop" },
  left: "/images/scenes/vitamin-c.jpg",
  right: "/images/scenes/hair-health.jpg",
};

export function formatPrice(value: number | null) {
  if (value === null) return "Price coming soon";
  return `${value.toLocaleString("en-US")} ${store.currency}`;
}
