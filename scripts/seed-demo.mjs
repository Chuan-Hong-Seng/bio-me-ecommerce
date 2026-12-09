// Demo data for the admin portal: dummy staff logins, demo customers and orders.
// Everything uses the "@biome.demo" email domain so it is easy to find and remove.
//
//   node --env-file=.env.local scripts/seed-demo.mjs          create (safe to re-run)
//   node --env-file=.env.local scripts/seed-demo.mjs --remove delete all demo data
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import pg from "pg";

const DOMAIN = "@biome.demo";
const ADMIN_PASSWORD = "BioMe-admin-2026";

const admins = [
  { name: "Store Owner", email: `owner${DOMAIN}` },
  { name: "Store Manager", email: `manager${DOMAIN}` },
];
const customers = [
  { name: "Alex Tan", email: `alex.tan${DOMAIN}`, phone: "+65 9123 4567", address: "Blk 123 Tampines St 11, #05-67", postalCode: "521123" },
  { name: "Priya Nair", email: `priya.nair${DOMAIN}`, phone: "+65 8234 5678", address: "45 Holland Grove Road", postalCode: "278812" },
  { name: "Daniel Lim", email: `daniel.lim${DOMAIN}`, phone: "+65 9345 6789", address: "Blk 9 Toa Payoh Lor 8, #12-30", postalCode: "310009" },
  { name: "Mei Ling Chen", email: `meiling.chen${DOMAIN}`, phone: "+65 8456 7890", address: "8 Marine Parade Road, #20-01", postalCode: "449276" },
];
// Demo prices only: real prices are not set yet.
const catalogue = [
  ["marine-collagen-powder", "Marine Collagen Powder", 45.9],
  ["magnesium-glycinate-gummies", "Magnesium Glycinate Gummies", 29.9],
  ["vitamin-c-zinc-elderberry-gummies", "Vitamin C Zinc Elderberry Gummies", 27.5],
  ["hair-health-gummies", "Hair Health Gummies", 32.9],
  ["digestive-enzyme-gummies", "Digestive Enzyme Gummies", 28.9],
  ["melatonin-gummies", "Melatonin Gummies", 24.9],
];
const orders = [
  // [customer, days ago, status, payment, [[product index, qty], ...], promo code]
  [0, 0, "pending", "Mobile wallet QR", [[0, 1], [5, 2]], "BIOME5"],
  [1, 1, "confirmed", "Bank transfer", [[3, 2]]],
  [2, 2, "pending", "Cash on delivery", [[2, 1], [4, 1]], "WELCOME10"],
  [3, 4, "shipped", "Mobile wallet QR", [[0, 2]], "WELCOME10"],
  [0, 9, "delivered", "Cash on delivery", [[1, 1]]],
  [1, 13, "delivered", "Mobile wallet QR", [[0, 1], [3, 1], [5, 1]], "BIOME5"],
  [2, 20, "cancelled", "Bank transfer", [[4, 3]]],
  [3, 27, "delivered", "Bank transfer", [[2, 2], [1, 1]], "WELCOME10"],
];
// Saved products: [customer, [product index, ...]]
const wishlists = [
  [0, [0, 3, 5]],
  [1, [0, 1]],
  [2, [0, 2, 3]],
  [3, [3, 4]],
];
const discountFor = (code, subtotal) =>
  code === "WELCOME10" ? Math.round(subtotal * 10) / 100 : code === "BIOME5" && subtotal >= 40 ? 5 : 0;

const db = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL });
await db.connect();

async function upsertUser({ name, email, role = "user", phone = null, address = null, postalCode = null, password }) {
  const found = await db.query(`SELECT id FROM "user" WHERE email = $1`, [email]);
  if (found.rows[0]) {
    await db.query(`UPDATE "user" SET role = $2 WHERE id = $1`, [found.rows[0].id, role]);
    return found.rows[0].id;
  }
  const id = randomUUID();
  await db.query(
    `INSERT INTO "user" (id, name, email, "emailVerified", role, phone, address, "postalCode", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, true, $4, $5, $6, $7, now() - interval '30 days', now())`,
    [id, name, email, role, phone, address, postalCode],
  );
  if (password) {
    await db.query(
      `INSERT INTO account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
       VALUES ($1, $2, 'credential', $2, $3, now(), now())`,
      [randomUUID(), id, await hashPassword(password)],
    );
  }
  return id;
}

try {
  // Demo users cascade to their orders, wishlist, sessions and accounts.
  const removed = await db.query(`DELETE FROM "user" WHERE email LIKE $1`, [`%${DOMAIN}`]);
  if (process.argv.includes("--remove")) {
    console.log(`removed ${removed.rowCount} demo users and their data`);
  } else {
    for (const a of admins) await upsertUser({ ...a, role: "admin", password: ADMIN_PASSWORD });
    const ids = [];
    for (const c of customers) ids.push(await upsertUser(c));

    let n = 1001;
    for (const [ci, daysAgo, status, payment, lines, code = null] of orders) {
      const c = customers[ci];
      const items = lines.map(([pi, qty]) => ({ slug: catalogue[pi][0], name: catalogue[pi][1], price: catalogue[pi][2], qty }));
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const discount = discountFor(code, subtotal);
      const delivery = subtotal - discount >= 60 ? 0 : 4;
      const { rows } = await db.query(
        `INSERT INTO customer_order (order_number, user_id, status, payment_method, promo_code, subtotal, discount, delivery_fee, total, shipping, created_at,
                                     payment_status, paid_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now() - make_interval(days => $11) - interval '3 hours',
                 CASE WHEN $3 IN ('confirmed', 'shipped', 'delivered') THEN 'paid' ELSE 'unpaid' END,
                 CASE WHEN $3 IN ('confirmed', 'shipped', 'delivered') THEN now() - make_interval(days => $11) ELSE NULL END)
         RETURNING id`,
        [`DEMO-${n++}`, ids[ci], status, payment, code, subtotal.toFixed(2), discount.toFixed(2), delivery,
          (subtotal - discount + delivery).toFixed(2), { name: c.name, phone: c.phone, address: c.address, postalCode: c.postalCode }, daysAgo],
      );
      await db.query(
        `INSERT INTO order_event (order_id, kind, message, created_at)
         SELECT id, 'placed', 'Order placed', created_at FROM customer_order WHERE id = $1`,
        [rows[0].id],
      );
      for (const i of items) {
        await db.query(`INSERT INTO customer_order_item (order_id, product_slug, name, quantity, unit_price) VALUES ($1, $2, $3, $4, $5)`, [
          rows[0].id, i.slug, i.name, i.qty, i.price,
        ]);
      }
    }
    for (const [ci, list] of wishlists) {
      for (const pi of list) {
        await db.query(`INSERT INTO wishlist_item (user_id, product_slug, created_at) VALUES ($1, $2, now() - interval '5 days')`, [ids[ci], catalogue[pi][0]]);
      }
    }
    console.log(`demo data ready: ${admins.length} admins, ${customers.length} customers, ${orders.length} orders, ${wishlists.flatMap((w) => w[1]).length} saved products`);
    console.log(`admin logins: ${admins.map((a) => a.email).join(", ")} (password: ${ADMIN_PASSWORD})`);
  }
} finally {
  await db.end();
}
