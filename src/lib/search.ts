/*
 * Product search, filters and sorting for the shop. Filter options are built
 * from the catalogue, so new products and flavours show up without code changes.
 */
import { goalLabel, goals, productTag, products, type Goal, type Product } from "./products";

export type SortKey = "featured" | "name-asc" | "name-desc" | "price-asc" | "price-desc";

export type ShopFilters = {
  q: string;
  goal: Goal[];
  format: string[];
  flavour: string[];
  diet: string[];
  sort: SortKey;
};

export const emptyFilters: ShopFilters = { q: "", goal: [], format: [], flavour: [], diet: [], sort: "featured" };

export const sortOptions: { id: SortKey; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "name-asc", label: "Name: A to Z" },
  { id: "name-desc", label: "Name: Z to A" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ");

/** Everything a shopper might type to find a product. */
function searchText(p: Product) {
  return norm(
    [p.name, p.tagline, p.promise, p.format, p.flavour, p.size, goalLabel(p.goal), productTag[p.slug], ...p.dietary, ...p.highlights.flatMap((h) => [h.title, h.text])].join(" "),
  );
}

const index = new Map(products.map((p) => [p.slug, searchText(p)]));

/** Every word typed must appear somewhere in the product's text. */
export function matchesQuery(p: Product, q: string) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = index.get(p.slug) ?? searchText(p);
  return words.every((w) => text.includes(w));
}

type FacetKey = "goal" | "format" | "flavour" | "diet";

const valuesOf: Record<FacetKey, (p: Product) => string[]> = {
  goal: (p) => [p.goal],
  format: (p) => [p.format],
  flavour: (p) => [p.flavour],
  diet: (p) => p.dietary,
};

function passes(p: Product, f: ShopFilters, skip?: FacetKey) {
  if (!matchesQuery(p, f.q)) return false;
  return (Object.keys(valuesOf) as FacetKey[]).every((k) => {
    if (k === skip) return true;
    const chosen = f[k] as string[];
    if (!chosen.length) return true;
    const have = valuesOf[k](p);
    // Dietary needs are "must have all"; the rest are "any of".
    return k === "diet" ? chosen.every((c) => have.includes(c)) : chosen.some((c) => have.includes(c));
  });
}

export function applyFilters(list: Product[], f: ShopFilters) {
  const out = list.filter((p) => passes(p, f));
  const byPrice = (dir: 1 | -1) => (a: Product, b: Product) => {
    // Products without a price go last.
    if (a.price === null) return b.price === null ? 0 : 1;
    if (b.price === null) return -1;
    return (a.price - b.price) * dir;
  };
  switch (f.sort) {
    case "name-asc":
      return out.sort((a, b) => a.name.localeCompare(b.name));
    case "name-desc":
      return out.sort((a, b) => b.name.localeCompare(a.name));
    case "price-asc":
      return out.sort(byPrice(1));
    case "price-desc":
      return out.sort(byPrice(-1));
    default:
      return out;
  }
}

export type FacetGroup = { key: FacetKey; label: string; options: { value: string; label: string; count: number }[] };

/** Filter groups with live counts (each count ignores its own group's selection). */
export function facets(list: Product[], f: ShopFilters): FacetGroup[] {
  const groups: { key: FacetKey; label: string; order?: string[]; label_?: (v: string) => string }[] = [
    { key: "goal", label: "Goal", order: goals.map((g) => g.id), label_: (v) => goalLabel(v as Goal) },
    { key: "format", label: "Format" },
    { key: "flavour", label: "Flavour" },
    { key: "diet", label: "Dietary" },
  ];
  return groups
    .map((g) => {
      const pool = list.filter((p) => passes(p, f, g.key));
      const all = [...new Set(list.flatMap(valuesOf[g.key]))];
      const sorted = g.order ? g.order.filter((v) => all.includes(v)) : all.sort((a, b) => a.localeCompare(b));
      return {
        key: g.key,
        label: g.label,
        options: sorted.map((v) => ({ value: v, label: g.label_ ? g.label_(v) : v, count: pool.filter((p) => valuesOf[g.key](p).includes(v)).length })),
      };
    })
    .filter((g) => g.options.length > 1 || g.key === "goal");
}

const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v.join(",") : (v ?? ""))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** Reads filters from URL search params (e.g. ?q=sleep&goal=beauty,sleep&sort=name-asc). */
export function parseFilters(sp: Record<string, string | string[] | undefined>): ShopFilters {
  const validGoals = goals.map((g) => g.id) as string[];
  const sort = sortOptions.some((o) => o.id === sp.sort) ? (sp.sort as SortKey) : "featured";
  return {
    q: typeof sp.q === "string" ? sp.q : "",
    goal: list(sp.goal).filter((g) => validGoals.includes(g)) as Goal[],
    format: list(sp.format),
    flavour: list(sp.flavour),
    diet: list(sp.diet),
    sort,
  };
}

export function filtersToQuery(f: ShopFilters) {
  const qs = new URLSearchParams();
  if (f.q.trim()) qs.set("q", f.q.trim());
  for (const k of ["goal", "format", "flavour", "diet"] as const) if (f[k].length) qs.set(k, f[k].join(","));
  if (f.sort !== "featured") qs.set("sort", f.sort);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const activeCount = (f: ShopFilters) => f.goal.length + f.format.length + f.flavour.length + f.diet.length;
