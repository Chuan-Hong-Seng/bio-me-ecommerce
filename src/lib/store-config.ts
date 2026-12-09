/** Store-wide settings. Prices and payment details arrive later (see MVP scope). */
export const store = {
  name: "BioMe",
  wordmarkSub: "wellness",
  tagline: "Better Bio. Better Me.",
  /** ISO currency code for all prices. */
  currency: "SGD",
  /** Short label shown in the header. */
  currencyLabel: "SGD $",
  /** Flat delivery fee in SGD, waived from `freeDeliveryFrom` (after discounts). */
  deliveryFee: 4,
  freeDeliveryFrom: 60,
  /** Offered through Stripe Checkout. No cash on delivery. */
  paymentMethods: ["Card", "PayNow", "Apple Pay", "Google Pay"],
  trustLine: "Premium quality · USA formulation",
  /** WhatsApp number in international format without "+", e.g. "6591234567". Empty hides the chat button. */
  whatsapp: "",
};

/** Brand strip at the very top of every page. */
export const promo = {
  title: "Better Bio. Better Me.",
  cta: { label: "Shop the range", href: "/shop" },
  marquee: ["Better Bio. Better Me.", "Zero sugar", "Vegan gummies", "Gelatin free", "Gluten free", "USA formulation", "Premium quality"],
};

/** Brand story used on the home page. */
export const brand = {
  definitions: [
    { word: "bio", kind: "noun, short for biology", meaning: "The vitamins, minerals, enzymes and collagen your body runs on." },
    { word: "me", kind: "pronoun", meaning: "You, every day. Hair, sleep, energy and digestion: the small things that add up." },
  ],
  statement: "BioMe is where the two meet. Simple, clean supplements made to fit real routines, for every body.",
  facts: ["Zero sugar gummies", "Vegan and gelatin free", "Gluten free", "USA formulation"],
};

const money = new Intl.NumberFormat("en-SG", { style: "currency", currency: store.currency, currencyDisplay: "narrowSymbol" });

/** e.g. 27.5 → "S$27.50". */
export function formatPrice(value: number | null) {
  if (value === null) return "Price coming soon";
  return `S${money.format(value)}`;
}

/** Delivery fee for an order total after discounts. */
export const deliveryFeeFor = (amount: number) => (amount >= store.freeDeliveryFrom ? 0 : store.deliveryFee);
