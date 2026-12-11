"use server";

import { getCatalog } from "@/lib/catalog";
import { matchesQuery } from "@/lib/search";
import { normalizeTerm, recordSearch } from "@/lib/search-data";

/**
 * Counts a shopper's search for the admin "Search" page. Public, so it only
 * takes the term: the result count is worked out here, not trusted from the browser.
 */
export async function logSearch(raw: unknown) {
  if (typeof raw !== "string") return;
  const term = normalizeTerm(raw);
  if (term.length < 2) return;
  try {
    const { products } = await getCatalog();
    await recordSearch(term, products.filter((p) => matchesQuery(p, term)).length);
  } catch (e) {
    // Counting is best effort; never break search for the shopper.
    console.error("logSearch failed", e);
  }
}
