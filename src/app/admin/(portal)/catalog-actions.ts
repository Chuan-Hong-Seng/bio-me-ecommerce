"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-data";
import { getPool } from "@/lib/db";
import { isImageUrl } from "@/lib/storage";

export type FormState = { error?: string; ok?: string; at?: number };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);
const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505";

/* ---------- Categories ---------- */

export async function saveCategory(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/categories");
  const id = text(form, "id");
  const name = text(form, "name", 60);
  const slug = slugify(text(form, "slug", 80) || name);
  const description = text(form, "description", 160);
  const sortOrder = Number.parseInt(text(form, "sortOrder"), 10) || 0;
  if (!name) return { error: "Enter a category name." };
  if (!slug) return { error: "The URL name needs at least one letter or number." };

  try {
    if (id) {
      await getPool().query(
        `UPDATE category SET name = $2, slug = $3, description = $4, sort_order = $5, updated_at = now() WHERE id = $1`,
        [id, name, slug, description, sortOrder],
      );
    } else {
      await getPool().query(`INSERT INTO category (name, slug, description, sort_order) VALUES ($1, $2, $3, $4)`, [name, slug, description, sortOrder]);
    }
  } catch (e) {
    if (isUniqueViolation(e)) return { error: `Another category already uses the URL name “${slug}”.` };
    throw e;
  }
  updateTag("catalog");
  refresh();
  return { ok: id ? "Category updated." : `“${name}” added.`, at: Date.now() };
}

export async function deleteCategory(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/categories");
  const id = text(form, "id");
  const { rows } = await getPool().query("SELECT count(*)::int AS n FROM product WHERE category_id = $1", [id]);
  if (rows[0].n > 0) return { error: `Move its ${rows[0].n} product${rows[0].n === 1 ? "" : "s"} to another category first.` };
  await getPool().query("DELETE FROM category WHERE id = $1", [id]);
  updateTag("catalog");
  refresh();
  return { ok: "Category deleted.", at: Date.now() };
}

/* ---------- Products ---------- */

export async function saveProduct(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/products");
  const id = text(form, "id");
  const name = text(form, "name", 120);
  const slug = slugify(text(form, "slug", 80) || name);
  const categoryId = text(form, "categoryId") || null;
  const priceRaw = text(form, "price", 12);
  const price = priceRaw === "" ? null : Number(priceRaw);
  const status = form.get("status") === "active" ? "active" : "draft";
  const images = form.getAll("images").map((v) => String(v).trim()).filter(Boolean).slice(0, 8);
  const titles = form.getAll("highlightTitle").map((v) => String(v).trim().slice(0, 80));
  const texts = form.getAll("highlightText").map((v) => String(v).trim().slice(0, 160));
  const highlights = titles.map((title, i) => ({ title, text: texts[i] ?? "" })).filter((h) => h.title).slice(0, 6);

  if (!name) return { error: "Enter a product name." };
  if (!slug) return { error: "The URL name needs at least one letter or number." };
  if (!categoryId) return { error: "Choose a category." };
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 99999)) return { error: "Enter a price in SGD, for example 29.90." };
  if (images.some((u) => !isImageUrl(u))) return { error: "Each image must be a site path (/images/…) or an https:// link." };
  if (status === "active" && images.length === 0) return { error: "Add at least one image before publishing." };

  const values = [
    name, slug, categoryId, text(form, "tagline", 120), text(form, "description", 1000), text(form, "format", 40), text(form, "size", 80),
    text(form, "flavour", 60), price, status, form.get("inStock") === "on", JSON.stringify(images), JSON.stringify(highlights),
    text(form, "howToUse", 600), form.getAll("dietary").map(String), form.getAll("certifications").map(String), text(form, "contains", 120), text(form, "deliveryTime", 120),
  ];
  try {
    if (id) {
      await getPool().query(
        `UPDATE product SET name = $1, slug = $2, category_id = $3, tagline = $4, description = $5, format = $6, size = $7, flavour = $8,
                price = $9, status = $10, in_stock = $11, images = $12, highlights = $13, how_to_use = $14, dietary = $15,
                certifications = $16, contains = $17, delivery_time = $18, updated_at = now()
          WHERE id = $19`,
        [...values, id],
      );
    } else {
      await getPool().query(
        `INSERT INTO product (name, slug, category_id, tagline, description, format, size, flavour, price, status, in_stock, images,
                              highlights, how_to_use, dietary, certifications, contains, delivery_time)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
        values,
      );
    }
  } catch (e) {
    if (isUniqueViolation(e)) return { error: `Another product already uses the URL name “${slug}”.` };
    throw e;
  }
  updateTag("catalog");
  redirect(`/admin/products?saved=${encodeURIComponent(name)}`);
}

export async function deleteProduct(form: FormData) {
  await requireAdmin("/admin/products");
  await getPool().query("DELETE FROM product WHERE id = $1", [String(form.get("id") ?? "")]);
  updateTag("catalog");
  redirect("/admin/products");
}
