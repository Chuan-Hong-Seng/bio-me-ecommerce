/*
 * Popular search keywords (picked by admins) and counts of what shoppers search.
 * Server-only. Admin pages must check the admin role first (see requireAdmin).
 */
import { getPool } from "./db";

export type SearchKeyword = { id: string; keyword: string; sortOrder: number; active: boolean };

export type SearchTermStat = {
  term: string;
  searches: number;
  zeroResults: number;
  lastResults: number;
  lastSearchedAt: string;
};

/** Longest search term we count; longer input is cut. */
export const MAX_TERM = 60;

/** Lowercase, single-spaced form used as the key for counting. */
export const normalizeTerm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim().slice(0, MAX_TERM);

export async function listKeywords(): Promise<SearchKeyword[]> {
  const { rows } = await getPool().query("SELECT id, keyword, sort_order, active FROM search_keyword ORDER BY sort_order, keyword");
  return rows.map((r) => ({ id: String(r.id), keyword: r.keyword, sortOrder: r.sort_order, active: r.active }));
}

/** Keywords shown in the store's search bar, in display order. */
export async function activeKeywords(): Promise<string[]> {
  const { rows } = await getPool().query("SELECT keyword FROM search_keyword WHERE active ORDER BY sort_order, keyword LIMIT 12");
  return rows.map((r) => r.keyword as string);
}

export async function listSearchTerms(limit = 200): Promise<{ terms: SearchTermStat[]; total: number; zero: number; now: number }> {
  const [{ rows }, { rows: sums }] = await Promise.all([
    getPool().query("SELECT * FROM search_term ORDER BY searches DESC, last_searched_at DESC LIMIT $1", [limit]),
    getPool().query("SELECT coalesce(sum(searches), 0)::int AS total, coalesce(sum(zero_results), 0)::int AS zero FROM search_term"),
  ]);
  return {
    terms: rows.map((r) => ({
      term: r.term,
      searches: r.searches,
      zeroResults: r.zero_results,
      lastResults: r.last_results,
      lastSearchedAt: (r.last_searched_at as Date).toISOString(),
    })),
    total: sums[0].total,
    zero: sums[0].zero,
    now: Date.now(),
  };
}

/** Counts one search. */
export async function recordSearch(term: string, results: number) {
  await getPool().query(
    `INSERT INTO search_term (term, searches, zero_results, last_results)
     VALUES ($1, 1, $2, $3)
     ON CONFLICT (term) DO UPDATE SET
       searches = search_term.searches + 1,
       zero_results = search_term.zero_results + $2,
       last_results = $3,
       last_searched_at = now()`,
    [term, results === 0 ? 1 : 0, results],
  );
}
