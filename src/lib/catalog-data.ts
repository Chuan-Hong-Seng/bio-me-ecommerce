/*
 * Categories and products managed in the admin portal. Server-only.
 * Callers must check the admin role first (see requireAdmin).
 */
import { galleryImages } from "./gallery-images";
import { getPool } from "./db";

export type Category = { id: string; slug: string; name: string; description: string; sortOrder: number; products: number };

export type Highlight = { title: string; text: string };

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  tagline: string;
  description: string;
  format: string;
  size: string;
  flavour: string;
  price: number | null;
  status: "draft" | "active";
  inStock: boolean;
  images: string[];
  highlights: Highlight[];
  deliveryTime: string;
  howToUse: string;
  dietary: string[];
  certifications: string[];
  contains: string;
  updatedAt: string;
};

/** Options offered as checkboxes on the product form. */
export const dietaryOptions = ["Zero sugar", "Vegan", "Gelatin free", "Gluten free"];
export const certificationOptions = ["cGMP certified", "HACCP certified", "Halal certified", "Lab tested", "USA formulation", "FDA registered facility"];
export const formatOptions = ["Gummies", "Powder", "Capsules", "Tablets", "Liquid"];

export async function listCategories(): Promise<Category[]> {
  const { rows } = await getPool().query(
    `SELECT c.id, c.slug, c.name, c.description, c.sort_order, count(p.id)::int AS products
       FROM category c LEFT JOIN product p ON p.category_id = c.id
      GROUP BY c.id ORDER BY c.sort_order, c.name`,
  );
  return rows.map((r) => ({ id: String(r.id), slug: r.slug, name: r.name, description: r.description, sortOrder: r.sort_order, products: r.products }));
}

const productSelect = `
  SELECT p.*, c.name AS category_name
    FROM product p LEFT JOIN category c ON c.id = p.category_id`;

const toProduct = (r: Record<string, unknown>): CatalogProduct => ({
  id: String(r.id),
  slug: r.slug as string,
  name: r.name as string,
  categoryId: r.category_id === null ? null : String(r.category_id),
  categoryName: (r.category_name as string) ?? null,
  tagline: r.tagline as string,
  description: r.description as string,
  format: r.format as string,
  size: r.size as string,
  flavour: r.flavour as string,
  price: r.price === null ? null : Number(r.price),
  status: r.status as CatalogProduct["status"],
  inStock: r.in_stock as boolean,
  images: galleryImages(r.images as string[]),
  highlights: r.highlights as Highlight[],
  deliveryTime: (r.delivery_time as string | undefined) ?? "",
  howToUse: r.how_to_use as string,
  dietary: r.dietary as string[],
  certifications: r.certifications as string[],
  contains: r.contains as string,
  updatedAt: new Date(r.updated_at as string).toISOString(),
});

export async function getProduct(id: string) {
  if (!/^\d+$/.test(id)) return null;
  const { rows } = await getPool().query(`${productSelect} WHERE p.id = $1`, [id]);
  return rows[0] ? toProduct(rows[0]) : null;
}

export type ProductFilters = {
  q?: string;
  category?: string;
  status?: string;
  stock?: string;
  price?: string;
  sort?: string;
  page?: number;
};

export const productSorts: Record<string, { label: string; sql: string }> = {
  oldest: { label: "Oldest first", sql: "p.created_at, p.id" },
  newest: { label: "Newest first", sql: "p.created_at DESC, p.id DESC" },
  name: { label: "Name A–Z", sql: "p.name, p.id" },
  "price-asc": { label: "Price: low to high", sql: "p.price ASC NULLS LAST, p.id" },
  "price-desc": { label: "Price: high to low", sql: "p.price DESC NULLS LAST, p.id" },
  updated: { label: "Recently edited", sql: "p.updated_at DESC, p.id DESC" },
};

export const productsPerPage = 10;

/** One page of products matching the admin list filters, plus counts for the header. */
export async function searchProducts(f: ProductFilters) {
  const where: string[] = [];
  const args: unknown[] = [];
  const arg = (v: unknown) => {
    args.push(v);
    return `$${args.length}`;
  };

  const q = f.q?.trim();
  if (q) {
    const like = arg(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    where.push(`(p.name ILIKE ${like} OR p.slug ILIKE ${like} OR p.tagline ILIKE ${like} OR p.format ILIKE ${like})`);
  }
  if (f.category === "none") where.push("p.category_id IS NULL");
  else if (f.category && /^\d+$/.test(f.category)) where.push(`p.category_id = ${arg(f.category)}`);
  if (f.status === "active" || f.status === "draft") where.push(`p.status = ${arg(f.status)}`);
  if (f.stock === "in") where.push("p.in_stock");
  if (f.stock === "out") where.push("NOT p.in_stock");
  if (f.price === "unset") where.push("p.price IS NULL");
  if (f.price === "set") where.push("p.price IS NOT NULL");

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const order = (productSorts[f.sort ?? ""] ?? productSorts.oldest).sql;

  // Counts and the page of rows in one round trip; the database is far from the app.
  const run = async (page: number) => {
    const { rows } = await getPool().query(
      `WITH matched AS (
         SELECT p.*, c.name AS category_name, row_number() OVER (ORDER BY ${order}) AS rn
           FROM product p LEFT JOIN category c ON c.id = p.category_id ${whereSql})
       SELECT (SELECT count(*)::int FROM product) AS all,
              (SELECT count(*)::int FROM product WHERE price IS NULL) AS unpriced,
              (SELECT count(*)::int FROM matched) AS matching,
              (SELECT coalesce(json_agg(m ORDER BY m.rn), '[]') FROM matched m
                WHERE m.rn > ${(page - 1) * productsPerPage} AND m.rn <= ${page * productsPerPage}) AS rows`,
      args,
    );
    return rows[0] as { all: number; unpriced: number; matching: number; rows: Record<string, unknown>[] };
  };

  let page = Math.max(1, f.page ?? 1);
  let result = await run(page);
  const pageCount = Math.max(1, Math.ceil(result.matching / productsPerPage));
  if (page > pageCount) {
    page = pageCount;
    result = await run(page);
  }
  const { all, unpriced, matching, rows } = result;
  return { products: rows.map(toProduct), total: all, unpriced, matching, page, pageCount };
}
