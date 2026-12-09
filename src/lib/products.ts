/*
 * Product types and presentation helpers for the storefront.
 *
 * The live catalogue comes from the database (see catalog.ts), managed in the admin portal.
 * `seedProducts` / `seedGoals` below are the original launch collection: they seed the
 * database (scripts/seed-catalog.mjs) and supply design details the admin doesn't edit
 * (card accent colour, collection number, short tag).
 */

/** A category's URL name, e.g. "beauty". */
export type Goal = string;

export type Highlight = { title: string; text: string };

export type Product = {
  slug: string;
  /** Number in the "BioMe Daily Collection" on the artwork. */
  collectionNo: string;
  name: string;
  tagline: string;
  /** Short line on the label, e.g. "Support your natural beauty". */
  promise: string;
  goal: Goal;
  format: string;
  size: string;
  flavour: string;
  highlights: Highlight[];
  /** Directions as printed on the artwork; null when not shown. */
  howToUse: string | null;
  /** Dietary badges printed on the label. */
  dietary: string[];
  certifications: string[];
  contains: string | null;
  price: number | null;
  /** Tailwind colour token name used as the product's accent. */
  accent: "berry" | "rose" | "amber" | "gold" | "navy";
  images: { card: string; gallery: string[] };
  /** Category name, e.g. "Sleep & calm". */
  goalLabel: string;
  /** Short outline tag shown on product cards. */
  tag: string;
  inStock: boolean;
};

export type GoalInfo = { id: Goal; label: string; blurb: string };

/** A launch-collection product as written below, before the catalogue adds labels. */
export type SeedProduct = Omit<Product, "goalLabel" | "tag" | "inStock">;

const gummyBadges = ["Zero sugar", "Vegan", "Gelatin free", "Gluten free"];

export const seedGoals: GoalInfo[] = [
  { id: "beauty", label: "Beauty", blurb: "Hair, skin and nails" },
  { id: "immunity", label: "Immunity", blurb: "Everyday defence" },
  { id: "sleep", label: "Sleep & calm", blurb: "Rest and recharge" },
  { id: "digestion", label: "Digestion", blurb: "A lighter you" },
];

export const seedProducts: SeedProduct[] = [
  {
    slug: "marine-collagen-powder",
    collectionNo: "01",
    name: "Marine Collagen Powder",
    tagline: "Beauty from within, every day.",
    promise: "Support your natural beauty",
    goal: "beauty",
    format: "Powder",
    size: "300 g · approx. 28 servings",
    flavour: "Strawberry",
    highlights: [
      { title: "10,000 mg marine collagen", text: "Hydrolysed fish collagen peptides per 10.7 g serving" },
      { title: "Supports healthy skin", text: "Beauty from within, every day" },
      { title: "Mixes in seconds", text: "1 scoop in 200–250 ml water, once daily" },
      { title: "Strawberry flavour", text: "300 g, approx. 28 servings" },
    ],
    howToUse: "Mix 1 scoop (10.7 g) into 200–250 ml of water, once daily.",
    dietary: [],
    certifications: ["cGMP certified", "HACCP certified", "Halal certified", "Lab tested", "USA formulation", "FDA registered facility"],
    contains: "Fish",
    price: null,
    accent: "rose",
    images: {
      card: "/images/scenes/marine-collagen.jpg",
      gallery: ["/images/scenes/marine-collagen.jpg", "/images/banners/marine-collagen.jpg", "/images/lifestyle/collagen-drink.jpg"],
    },
  },
  {
    slug: "magnesium-glycinate-gummies",
    collectionNo: "02",
    name: "Magnesium Glycinate Gummies",
    tagline: "Relax. Recharge. A healthier you.",
    promise: "Support your natural balance",
    goal: "sleep",
    format: "Gummies",
    size: "60 gummies · 180 g",
    flavour: "Mixed berry",
    highlights: [
      { title: "250 mg magnesium glycinate", text: "Per serving" },
      { title: "Vitamin D3", text: "25 mcg (1,000 IU) per serving" },
      { title: "Zinc", text: "5 mg zinc citrate per serving" },
      { title: "Easy evening habit", text: "Adults chew 2 gummies daily" },
    ],
    howToUse: "Adults chew 2 gummies daily.",
    dietary: gummyBadges,
    certifications: ["Premium quality", "USA formulation"],
    contains: null,
    price: null,
    accent: "berry",
    images: {
      card: "/images/scenes/magnesium.jpg",
      gallery: ["/images/scenes/magnesium.jpg", "/images/banners/magnesium.jpg"],
    },
  },
  {
    slug: "vitamin-c-zinc-elderberry-gummies",
    collectionNo: "03",
    name: "Vitamin C Zinc Elderberry Gummies",
    tagline: "Daily support for a stronger you.",
    promise: "Immune support every day",
    goal: "immunity",
    format: "Gummies",
    size: "60 gummies · 180 g",
    flavour: "Mixed berry",
    highlights: [
      { title: "Vitamin C 120 mg", text: "133% daily value per serving" },
      { title: "Zinc + selenium", text: "5 mg zinc · 55 mcg selenium" },
      { title: "Vitamin D3 800 IU", text: "20 mcg per serving" },
      { title: "300 mg elderberry extract", text: "Sambucus nigra fruit extract" },
    ],
    howToUse: null,
    dietary: gummyBadges,
    certifications: ["Premium quality", "USA formulation"],
    contains: null,
    price: null,
    accent: "amber",
    images: {
      card: "/images/scenes/vitamin-c.jpg",
      gallery: ["/images/scenes/vitamin-c.jpg", "/images/banners/vitamin-c.jpg", "/images/lifestyle/vitamin-c-run.jpg"],
    },
  },
  {
    slug: "hair-health-gummies",
    collectionNo: "04",
    name: "Hair Health Gummies",
    tagline: "Healthier hair. More you.",
    promise: "Support your natural beauty",
    goal: "beauty",
    format: "Gummies",
    size: "80 gummies · 180 g",
    flavour: "Mixed berry",
    highlights: [
      { title: "Biotin (vitamin B7)", text: "The classic hair, skin and nails nutrient" },
      { title: "35 mg silica", text: "From bamboo extract" },
      { title: "Vitamin C + B12", text: "80 mg vitamin C · 4 mcg B12" },
      { title: "Zinc + selenium", text: "Plus 100 mg inositol" },
    ],
    howToUse: null,
    dietary: gummyBadges,
    certifications: ["Premium quality", "USA formulation"],
    contains: null,
    price: null,
    accent: "berry",
    images: {
      card: "/images/scenes/hair-health.jpg",
      gallery: ["/images/scenes/hair-health.jpg", "/images/banners/hair-health.jpg", "/images/lifestyle/hair-model.jpg", "/images/lifestyle/hair-health-ad.jpg"],
    },
  },
  {
    slug: "digestive-enzyme-gummies",
    collectionNo: "05",
    name: "Digestive Enzyme Gummies",
    tagline: "Happy digestion. A lighter you.",
    promise: "Support your digestive wellness naturally",
    goal: "digestion",
    format: "Gummies",
    size: "60 gummies · 180 g",
    flavour: "Berry",
    highlights: [
      { title: "4 digestive enzymes", text: "Plus prebiotic fibre" },
      { title: "Amylase · protease", text: "For carbohydrates and protein" },
      { title: "Lipase · lactase", text: "For fats and dairy" },
      { title: "500 mg prebiotic fibre", text: "Inulin in every serving" },
    ],
    howToUse: "Adults chew 2 gummies daily with food.",
    dietary: gummyBadges,
    certifications: ["Premium quality", "USA formulation"],
    contains: null,
    price: null,
    accent: "gold",
    images: {
      card: "/images/scenes/digestive-enzyme.jpg",
      gallery: ["/images/scenes/digestive-enzyme.jpg", "/images/banners/digestive-enzyme.jpg"],
    },
  },
  {
    slug: "melatonin-gummies",
    collectionNo: "08",
    name: "Melatonin Gummies",
    tagline: "Rest well. A better tomorrow.",
    promise: "Support your natural sleep cycle",
    goal: "sleep",
    format: "Gummies",
    size: "60 gummies · 60 servings",
    flavour: "Blueberry",
    highlights: [
      { title: "5 mg melatonin", text: "Per gummy" },
      { title: "+ Vitamin B6", text: "1 mg pyridoxine per gummy" },
      { title: "Part of your bedtime routine", text: "1 gummy, 30–60 min before bed" },
      { title: "Blueberry flavour", text: "60 gummies · 60 servings" },
    ],
    howToUse: "Take 1 gummy 30–60 minutes before bed.",
    dietary: gummyBadges,
    certifications: ["Premium quality", "USA formulation"],
    contains: null,
    price: null,
    accent: "navy",
    images: {
      card: "/images/scenes/melatonin.jpg",
      gallery: ["/images/scenes/melatonin.jpg", "/images/banners/melatonin.jpg", "/images/scenes/melatonin-2.jpg"],
    },
  },
];

/** Short outline tag shown on product cards. */
export const productTag: Record<string, string> = {
  "marine-collagen-powder": "Beauty powder",
  "magnesium-glycinate-gummies": "Calm gummies",
  "vitamin-c-zinc-elderberry-gummies": "Immunity",
  "hair-health-gummies": "Hair, skin & nails",
  "digestive-enzyme-gummies": "Gut health",
  "melatonin-gummies": "Sleep",
};

/** Card background per product accent (theme tokens). */
export const tintClass: Record<Product["accent"], string> = {
  rose: "bg-tint-rose",
  berry: "bg-tint-berry",
  amber: "bg-tint-peach",
  gold: "bg-tint-gold",
  navy: "bg-tint-sky",
};

/** Solid badge colour per product accent. */
export const accentClass: Record<Product["accent"], string> = {
  rose: "bg-rose",
  berry: "bg-berry",
  amber: "bg-amber",
  gold: "bg-gold-deep",
  navy: "bg-navy",
};

const accents: Product["accent"][] = ["berry", "rose", "amber", "gold", "navy"];

/** Design details for a product: the launch values by slug, or a rotating accent for new products. */
export function designFor(slug: string, index: number) {
  const seed = seedProducts.find((p) => p.slug === slug);
  return {
    accent: seed?.accent ?? accents[index % accents.length],
    collectionNo: seed?.collectionNo ?? String(index + 1).padStart(2, "0"),
    tag: productTag[slug] as string | undefined,
  };
}
