"use server";

import type { PoolClient } from "pg";
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-data";
import { getPool } from "@/lib/db";
import { isOptionKind, type OptionKind } from "@/lib/product-options";
import type { FormState } from "./catalog-actions";

const PATH = "/admin/product-options";
const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);
const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505";
const cleanLabel = (raw: string) => raw.replace(/\s+/g, " ").trim().slice(0, 40);
const noun: Record<OptionKind, string> = { dietary: "dietary badge", certification: "certification", format: "format" };

/** Product pages show these labels through the cached catalogue. */
function done(ok: string): FormState {
  updateTag("catalog");
  refresh();
  return { ok, at: Date.now() };
}

async function inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

/** Swaps `from` for `to` (or removes it when `to` is null) on every product using it. */
async function updateProducts(client: PoolClient, kind: OptionKind, from: string, to: string | null) {
  if (kind === "format") {
    await client.query("UPDATE product SET format = $2, updated_at = now() WHERE format = $1", [from, to ?? ""]);
    return;
  }
  const column = kind === "dietary" ? "dietary" : "certifications";
  const value =
    to === null
      ? `array_remove(${column}, $1)`
      : // Replace, then drop a duplicate if the product already had the new label.
        `ARRAY(SELECT v FROM (SELECT DISTINCT ON (v) v, n FROM unnest(array_replace(${column}, $1, $2)) WITH ORDINALITY AS t(v, n) ORDER BY v, n) s ORDER BY n)`;
  await client.query(`UPDATE product SET ${column} = ${value}, updated_at = now() WHERE $1 = ANY (${column})`, to === null ? [from] : [from, to]);
}

export async function addOption(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin(PATH);
  const kind = text(form, "kind");
  const label = cleanLabel(text(form, "label", 60));
  if (!isOptionKind(kind)) return { error: "Unknown option type." };
  if (label.length < 2) return { error: "Enter at least 2 characters." };
  try {
    await getPool().query(
      `INSERT INTO product_option (kind, label, sort_order)
       VALUES ($1, $2, (SELECT coalesce(max(sort_order), 0) + 1 FROM product_option WHERE kind = $1))`,
      [kind, label],
    );
  } catch (e) {
    if (isUniqueViolation(e)) return { error: `“${label}” is already in the list.` };
    throw e;
  }
  return done(`“${label}” added.`);
}

/** Renames an option and every product that uses it. */
export async function renameOption(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin(PATH);
  const id = text(form, "id");
  const label = cleanLabel(text(form, "label", 60));
  if (label.length < 2) return { error: "Enter at least 2 characters." };
  try {
    const result = await inTransaction(async (client) => {
      const { rows } = await client.query("SELECT kind, label FROM product_option WHERE id = $1 FOR UPDATE", [id]);
      if (!rows[0]) return "missing";
      if (rows[0].label === label) return "same";
      await client.query("UPDATE product_option SET label = $2, updated_at = now() WHERE id = $1", [id, label]);
      await updateProducts(client, rows[0].kind, rows[0].label, label);
      return "ok";
    });
    if (result === "missing") return { error: "That option no longer exists." };
  } catch (e) {
    if (isUniqueViolation(e)) return { error: `“${label}” is already in the list.` };
    throw e;
  }
  return done("Saved. Products using it were updated.");
}

/** Swaps an option with its neighbour above or below. */
export async function moveOption(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin(PATH);
  const id = text(form, "id");
  const up = text(form, "dir") === "up";
  const moved = await inTransaction(async (client) => {
    const { rows: own } = await client.query("SELECT kind FROM product_option WHERE id = $1", [id]);
    if (!own[0]) return false;
    const { rows } = await client.query("SELECT id FROM product_option WHERE kind = $1 ORDER BY sort_order, label FOR UPDATE", [own[0].kind]);
    const ids = rows.map((r) => String(r.id));
    const i = ids.indexOf(id);
    const j = up ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return false;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await client.query(
      `UPDATE product_option o SET sort_order = x.n, updated_at = now()
         FROM unnest($1::bigint[]) WITH ORDINALITY AS x(id, n) WHERE o.id = x.id`,
      [ids],
    );
    return true;
  });
  return moved ? done("Order updated.") : {};
}

/** Deletes an option and takes it off every product that uses it. */
export async function deleteOption(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin(PATH);
  const removed = await inTransaction(async (client) => {
    const { rows } = await client.query("DELETE FROM product_option WHERE id = $1 RETURNING kind, label", [text(form, "id")]);
    if (!rows[0]) return null;
    await updateProducts(client, rows[0].kind, rows[0].label, null);
    return rows[0] as { kind: OptionKind; label: string };
  });
  if (!removed) return { error: "That option no longer exists." };
  return done(`${noun[removed.kind].charAt(0).toUpperCase() + noun[removed.kind].slice(1)} “${removed.label}” removed.`);
}
