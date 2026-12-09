// Copies the current catalogue (src/lib/products.ts) into the category and
// product tables, so the admin portal starts with the real range.
// Skips anything whose slug already exists, so it is safe to re-run.
//
//   node --env-file=.env.local scripts/seed-catalog.mjs
import pg from "pg";
import { seedGoals as goals, seedProducts as products } from "../src/lib/products.ts";

const db = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL });
await db.connect();
try {
  let cats = 0;
  let items = 0;
  for (const [i, g] of goals.entries()) {
    const r = await db.query(
      `INSERT INTO category (slug, name, description, sort_order) VALUES ($1, $2, $3, $4) ON CONFLICT (slug) DO NOTHING`,
      [g.id, g.label, g.blurb, i + 1],
    );
    cats += r.rowCount;
  }
  for (const p of products) {
    const r = await db.query(
      `INSERT INTO product (slug, name, category_id, tagline, description, format, size, flavour, price, status, images,
                            highlights, how_to_use, dietary, certifications, contains)
       VALUES ($1, $2, (SELECT id FROM category WHERE slug = $3), $4, $5, $6, $7, $8, $9, 'active', $10, $11, $12, $13, $14, $15)
       ON CONFLICT (slug) DO NOTHING`,
      [p.slug, p.name, p.goal, p.tagline, p.promise, p.format, p.size, p.flavour, p.price,
        JSON.stringify(p.images.gallery), JSON.stringify(p.highlights), p.howToUse ?? "", p.dietary, p.certifications, p.contains ?? ""],
    );
    items += r.rowCount;
  }
  console.log(`catalogue seeded: ${cats} new categories, ${items} new products`);
} finally {
  await db.end();
}
