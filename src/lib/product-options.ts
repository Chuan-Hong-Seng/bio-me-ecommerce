/*
 * Choices offered on the product form (dietary badges, certifications, formats),
 * managed in Admin > Product options. Server-only.
 */
import { getPool } from "./db";

export const optionKinds = ["dietary", "certification", "format"] as const;
export type OptionKind = (typeof optionKinds)[number];
export const isOptionKind = (v: string): v is OptionKind => (optionKinds as readonly string[]).includes(v);

export type ProductOption = { id: string; kind: OptionKind; label: string; sortOrder: number; used: number };

/** Every option with how many products use it, in display order. */
export async function listProductOptions(): Promise<ProductOption[]> {
  const { rows } = await getPool().query(`
    SELECT o.id, o.kind, o.label, o.sort_order,
           (SELECT count(*)::int FROM product p
             WHERE CASE o.kind
                     WHEN 'dietary' THEN o.label = ANY (p.dietary)
                     WHEN 'certification' THEN o.label = ANY (p.certifications)
                     ELSE p.format = o.label
                   END) AS used
      FROM product_option o
     ORDER BY o.kind, o.sort_order, o.label`);
  return rows.map((r) => ({ id: String(r.id), kind: r.kind, label: r.label, sortOrder: r.sort_order, used: r.used }));
}

/** Option labels for the product form checkboxes and format list. */
export async function productFormOptions(): Promise<{ dietary: string[]; certifications: string[]; formats: string[] }> {
  const { rows } = await getPool().query("SELECT kind, label FROM product_option ORDER BY sort_order, label");
  const of = (kind: OptionKind) => rows.filter((r) => r.kind === kind).map((r) => r.label as string);
  return { dietary: of("dietary"), certifications: of("certification"), formats: of("format") };
}
