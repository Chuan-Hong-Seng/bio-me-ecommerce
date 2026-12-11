"use server";

import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-data";
import { getPool } from "@/lib/db";
import { normalizeTerm } from "@/lib/search-data";
import type { FormState } from "./catalog-actions";

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);
const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505";

/** The store search bar reads keywords through the cached catalogue. */
function done(ok: string): FormState {
  updateTag("catalog");
  refresh();
  return { ok, at: Date.now() };
}

/** Tidies a keyword for display: single spaces, first letter capitalised. */
function cleanKeyword(raw: string) {
  const k = raw.replace(/\s+/g, " ").trim().slice(0, 40);
  return k.charAt(0).toUpperCase() + k.slice(1);
}

/** Adds a keyword to the end of the list. */
export async function addKeyword(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/search");
  const keyword = cleanKeyword(text(form, "keyword", 60));
  if (keyword.length < 2) return { error: "Enter a keyword of at least 2 characters." };
  try {
    await getPool().query(
      `INSERT INTO search_keyword (keyword, sort_order)
       VALUES ($1, (SELECT coalesce(max(sort_order), 0) + 1 FROM search_keyword))`,
      [keyword],
    );
  } catch (e) {
    if (isUniqueViolation(e)) return { error: `“${keyword}” is already a popular search.` };
    throw e;
  }
  return done(`“${keyword}” added.`);
}

/** Renames a keyword. */
export async function renameKeyword(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/search");
  const keyword = cleanKeyword(text(form, "keyword", 60));
  if (keyword.length < 2) return { error: "Enter a keyword of at least 2 characters." };
  try {
    const { rowCount } = await getPool().query("UPDATE search_keyword SET keyword = $2, updated_at = now() WHERE id = $1", [text(form, "id"), keyword]);
    if (!rowCount) return { error: "That keyword no longer exists." };
  } catch (e) {
    if (isUniqueViolation(e)) return { error: `“${keyword}” is already a popular search.` };
    throw e;
  }
  return done("Keyword saved.");
}

/** Shows or hides a keyword in the store without deleting it. */
export async function setKeywordActive(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/search");
  const active = text(form, "active") === "true";
  await getPool().query("UPDATE search_keyword SET active = $2, updated_at = now() WHERE id = $1", [text(form, "id"), active]);
  return done(active ? "Keyword shown in the store." : "Keyword hidden from the store.");
}

/** Swaps a keyword with its neighbour above or below. */
export async function moveKeyword(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/search");
  const id = text(form, "id");
  const up = text(form, "dir") === "up";
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT id FROM search_keyword ORDER BY sort_order, keyword FOR UPDATE");
    const ids = rows.map((r) => String(r.id));
    const i = ids.indexOf(id);
    const j = up ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) {
      await client.query("ROLLBACK");
      return {};
    }
    [ids[i], ids[j]] = [ids[j], ids[i]];
    // Renumber the whole list so the order is always 1, 2, 3…
    await client.query(
      `UPDATE search_keyword k SET sort_order = o.n, updated_at = now()
         FROM unnest($1::bigint[]) WITH ORDINALITY AS o(id, n) WHERE k.id = o.id`,
      [ids],
    );
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
  return done("Order updated.");
}

export async function deleteKeyword(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/search");
  const { rows } = await getPool().query("DELETE FROM search_keyword WHERE id = $1 RETURNING keyword", [text(form, "id")]);
  if (!rows[0]) return { error: "That keyword no longer exists." };
  return done(`“${rows[0].keyword}” removed.`);
}

/** Removes a shopper search from the list (e.g. a typo or junk). */
export async function deleteSearchTerm(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin("/admin/search");
  await getPool().query("DELETE FROM search_term WHERE term = $1", [normalizeTerm(text(form, "term", 100))]);
  refresh();
  return { ok: "Search removed from the list.", at: Date.now() };
}
