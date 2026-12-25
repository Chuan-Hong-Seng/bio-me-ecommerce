"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import type { Catalog } from "@/lib/catalog";
import { defaultDelivery } from "@/lib/delivery-rules";
import type { Product } from "@/lib/products";
import { todaySG } from "@/lib/promotions";

type CatalogValue = Catalog & {
  /** Singapore calendar day, or null in the prerender fallback before the request day is known. */
  today: string | null;
};

const CatalogContext = createContext<CatalogValue>({ products: [], goals: [], popularSearches: [], delivery: defaultDelivery, today: null });

const noSubscribe = () => () => {};

/** Today's Singapore day in the browser; null in server HTML and during hydration. */
function useTodaySG() {
  return useSyncExternalStore(noSubscribe, () => todaySG(), () => null);
}

/**
 * Hands the server-loaded catalogue to client components (cart, search, shop filters).
 * Sale end dates depend on today's date, which can't be baked into prerendered HTML, so the
 * day is read in the browser after hydration. (A Suspense fallback here used to send every
 * page's HTML twice: once as the fallback and once when the day was known.)
 */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  const today = useTodaySG();
  const value = useMemo(() => ({ ...catalog, today }), [catalog, today]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const catalog = useContext(CatalogContext);
  return useMemo(() => {
    const bySlug = new Map(catalog.products.map((p) => [p.slug, p]));
    return {
      ...catalog,
      getProduct: (slug: string): Product | undefined => bySlug.get(slug),
      goalLabel: (id: string) => catalog.goals.find((g) => g.id === id)?.label ?? id,
    };
  }, [catalog]);
}

/** Singapore calendar day for sale prices, or null until the request day is known. */
export function useSaleToday() {
  return useContext(CatalogContext).today;
}
