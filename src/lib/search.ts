/*
 * Product search, filters and sorting for the shop. Filter options are built
 * from the catalogue, so new products and flavours show up without code changes.
 */
import type { Goal, Product } from "./products";
import { getSale, pricing } from "./promotions";

export type SortKey = "featured" | "new" | "name-asc" | "name-desc" | "price-asc" | "price-desc";

export type ShopFilters = {
  q: string;
  goal: Goal[];
  format: string[];
  flavour: string[];
  diet: string[];
  /** Only products on sale. */
  sale: boolean;
  sort: SortKey;
};

export const emptyFilters: ShopFilters = { q: "", goal: [], format: [], flavour: [], diet: [], sale: false, sort: "featured" };

export const sortOptions: { id: SortKey; label: string }[] = [
  { id: "featured", label: "Featured" },
  // Newest = highest collection number first, until real launch dates are added.
  { id: "new", label: "Newest" },
  { id: "name-asc", label: "Name: A to Z" },
  { id: "name-desc", label: "Name: Z to A" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ");

/** Everything a shopper might type to find a product. */
function searchText(p: Product) {
  return norm(
    [p.name, p.tagline, p.promise, p.format, p.flavour, p.size, p.goalLabel, p.tag, ...p.dietary, ...p.highlights.flatMap((h) => [h.title, h.text])].join(" "),
  );
}

// Search text per product object; the catalogue is replaced whole when it changes.
const index = new WeakMap<Product, string>();

/** Every word typed must appear somewhere in the product's text. */
export function matchesQuery(p: Product, q: string) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  let text = index.get(p);
  if (text === undefined) index.set(p, (text = searchText(p)));
  return words.every((w) => text.includes(w));
}

type FacetKey = "goal" | "format" | "flavour" | "diet" | "offer";

export const ON_SALE = "On sale";

const valuesOf = (today?: string | null): Record<FacetKey, (p: Product) => string[]> => ({
  goal: (p) => [p.goal],
  format: (p) => [p.format],
  flavour: (p) => [p.flavour],
  diet: (p) => p.dietary,
  offer: (p) => (getSale(p, today) ? [ON_SALE] : []),
});

function passes(p: Product, f: ShopFilters, today?: string | null, skip?: FacetKey) {
  if (!matchesQuery(p, f.q)) return false;
  const values = valuesOf(today);
  return (Object.keys(values) as FacetKey[]).every((k) => {
    if (k === skip) return true;
    const chosen = k === "offer" ? (f.sale ? [ON_SALE] : []) : (f[k] as string[]);
    if (!chosen.length) return true;
    const have = values[k](p);
    // Dietary needs are "must have all"; the rest are "any of".
    return k === "diet" ? chosen.every((c) => have.includes(c)) : chosen.some((c) => have.includes(c));
  });
}

export function applyFilters(list: Product[], f: ShopFilters, today?: string | null) {
  const out = list.filter((p) => passes(p, f, today));
  const byPrice = (dir: 1 | -1) => (a: Product, b: Product) => {
    // Products without a price go last.
    const pa = pricing(a, today).current;
    const pb = pricing(b, today).current;
    if (pa === null) return pb === null ? 0 : 1;
    if (pb === null) return -1;
    return (pa - pb) * dir;
  };
  switch (f.sort) {
    case "new":
      return out.sort((a, b) => Number(b.collectionNo) - Number(a.collectionNo));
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
export function facets(list: Product[], f: ShopFilters, today?: string | null): FacetGroup[] {
  const groups: { key: FacetKey; label: string; order?: string[]; label_?: (v: string) => string }[] = [
    // Goals keep catalogue order (categories' display order), labelled by name.
    { key: "goal", label: "Goal", order: [...new Set(list.map((p) => p.goal))], label_: (v) => list.find((p) => p.goal === v)?.goalLabel ?? v },
    { key: "format", label: "Format" },
    { key: "flavour", label: "Flavour" },
    { key: "diet", label: "Dietary" },
    { key: "offer", label: "Offers" },
  ];
  const values = valuesOf(today);
  return groups
    .map((g) => {
      const pool = list.filter((p) => passes(p, f, today, g.key));
      const all = [...new Set(list.flatMap(values[g.key]))];
      const sorted = g.order ? g.order.filter((v) => all.includes(v)) : all.sort((a, b) => a.localeCompare(b));
      return {
        key: g.key,
        label: g.label,
        options: sorted.map((v) => ({ value: v, label: g.label_ ? g.label_(v) : v, count: pool.filter((p) => values[g.key](p).includes(v)).length })),
      };
    })
    .filter((g) => g.options.length > 1 || g.key === "goal" || g.key === "offer");
}

const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v.join(",") : (v ?? ""))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** Reads filters from URL search params (e.g. ?q=sleep&goal=beauty,sleep&sort=name-asc). */
export function parseFilters(sp: Record<string, string | string[] | undefined>): ShopFilters {
  const sort = sortOptions.some((o) => o.id === sp.sort) ? (sp.sort as SortKey) : "featured";
  return {
    q: typeof sp.q === "string" ? sp.q : "",
    // Category URL names; one that no longer exists simply matches nothing.
    // ?category= is the name ad and feed links use; ?goal= is the shop's own.
    goal: [...new Set([...list(sp.goal), ...list(sp.category)])].filter((g) => /^[a-z0-9-]{1,80}$/.test(g)),
    format: list(sp.format),
    flavour: list(sp.flavour),
    diet: list(sp.diet),
    sale: sp.sale === "1",
    sort,
  };
}

export function filtersToQuery(f: ShopFilters) {
  const qs = new URLSearchParams();
  if (f.q.trim()) qs.set("q", f.q.trim());
  for (const k of ["goal", "format", "flavour", "diet"] as const) if (f[k].length) qs.set(k, f[k].join(","));
  if (f.sale) qs.set("sale", "1");
  if (f.sort !== "featured") qs.set("sort", f.sort);
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** Shop address for these filters: one category alone gets its clean page (/shop/beauty). */
export function shopPath(f: ShopFilters) {
  const onlyGoal = f.goal.length === 1 && !f.q.trim() && !f.format.length && !f.flavour.length && !f.diet.length && !f.sale;
  if (!onlyGoal) return `/shop${filtersToQuery(f)}`;
  return `/shop/${f.goal[0]}${f.sort !== "featured" ? `?sort=${f.sort}` : ""}`;
}

export const activeCount = (f: ShopFilters) => f.goal.length + f.format.length + f.flavour.length + f.diet.length + (f.sale ? 1 : 0);

/** Values currently selected in a filter group. */
export const selectedValues = (f: ShopFilters, k: FacetKey): string[] => (k === "offer" ? (f.sale ? [ON_SALE] : []) : (f[k] as string[]));

/** Turns one filter value on or off. */
export function toggleValue(f: ShopFilters, k: FacetKey, v: string): ShopFilters {
  if (k === "offer") return { ...f, sale: !f.sale };
  const cur = f[k] as string[];
  return { ...f, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
}

export type { FacetKey };
