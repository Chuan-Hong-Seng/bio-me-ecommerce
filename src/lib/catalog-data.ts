/*
 * Categories and products managed in the admin portal. Server-only.
 * Callers must check the admin role first (see requireAdmin).
 */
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
  images: r.images as string[],
  highlights: r.highlights as Highlight[],
  howToUse: r.how_to_use as string,
  dietary: r.dietary as string[],
  certifications: r.certifications as string[],
  contains: r.contains as string,
  updatedAt: new Date(r.updated_at as string).toISOString(),
});

export async function listProducts() {
  const { rows } = await getPool().query(`${productSelect} ORDER BY p.created_at, p.id`);
  return rows.map(toProduct);
}

export async function getProduct(id: string) {
  if (!/^\d+$/.test(id)) return null;
  const { rows } = await getPool().query(`${productSelect} WHERE p.id = $1`, [id]);
  return rows[0] ? toProduct(rows[0]) : null;
}
