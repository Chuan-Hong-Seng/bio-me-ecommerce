/*
 * The live storefront catalogue: active products and their categories from the database.
 * Cached under the "catalog" tag; admin saves call updateTag("catalog") so the shop
 * shows changes straight away.
 */
import { cacheLife, cacheTag } from "next/cache";
import { galleryImages } from "./gallery-images";
import { getPool } from "./db";
import { activeKeywords } from "./search-data";
import type { DeliverySettings } from "./delivery-rules";
import { readDelivery } from "./delivery-settings";
import { packedUnitGrams } from "./parcel";
import { designFor, type GoalInfo, type Product } from "./products";
import { parseSale } from "./promotions";

export type Catalog = {
  products: Product[];
  goals: GoalInfo[];
  /** Keywords under the search bar, picked in Admin → Search. */
  popularSearches: string[];
  /** Fee and free-delivery threshold, set in Admin → Delivery. */
  delivery: DeliverySettings;
};

/** Shown when a product has no image yet. */
const PLACEHOLDER_IMAGE = "/images/brand/logo-card-light.jpg";

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag("catalog");
  cacheLife("max");

  const [{ rows: cats }, { rows }, popularSearches, delivery] = await Promise.all([
    getPool().query(
      `SELECT c.slug, c.name, c.description FROM category c
        WHERE EXISTS (SELECT 1 FROM product p WHERE p.category_id = c.id AND p.status = 'active')
        ORDER BY c.sort_order, c.name`,
    ),
    getPool().query(
      `SELECT p.*, c.slug AS goal, c.name AS goal_label
         FROM product p JOIN category c ON c.id = p.category_id
        WHERE p.status = 'active'
        ORDER BY p.created_at, p.id`,
    ),
    // Before migration 006 runs there is no keyword table; show none rather than fail.
    activeKeywords().catch(() => [] as string[]),
    readDelivery(),
  ]);

  const products: Product[] = rows.map((r, i) => {
    const design = designFor(r.slug, i);
    const images = galleryImages(r.images);
    if (!images.length) images.push(PLACEHOLDER_IMAGE);
    return {
      slug: r.slug,
      collectionNo: design.collectionNo,
      name: r.name,
      tagline: r.tagline,
      promise: r.description,
      goal: r.goal,
      goalLabel: r.goal_label,
      tag: design.tag ?? r.goal_label,
      format: r.format,
      size: r.size,
      flavour: r.flavour,
      highlights: r.highlights,
      deliveryTime: r.delivery_time ?? "",
      howToUse: r.how_to_use || null,
      dietary: r.dietary,
      certifications: r.certifications,
      contains: r.contains || null,
      price: r.price === null ? null : Number(r.price),
      weightGrams: packedUnitGrams({ slug: r.slug, size: r.size, format: r.format, weightGrams: Number(r.weight_grams) || 0 }),
      accent: design.accent,
      images: { card: images[0], gallery: images },
      inStock: r.in_stock,
      sale: parseSale(r.sale_percent, r.sale_label, r.sale_ends_on),
    };
  });

  return { products, goals: cats.map((c) => ({ id: c.slug, label: c.name, blurb: c.description })), popularSearches, delivery };
}

/** One active product by URL name, or undefined. */
export async function getCatalogProduct(slug: string) {
  return (await getCatalog()).products.find((p) => p.slug === slug);
}
