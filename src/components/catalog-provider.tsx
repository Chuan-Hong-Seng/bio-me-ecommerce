"use client";

import { io } from "next/cache";
import { createContext, Suspense, use, useContext, useMemo } from "react";
import type { Catalog } from "@/lib/catalog";
import { defaultDelivery } from "@/lib/delivery-rules";
import type { Product } from "@/lib/products";
import { todaySG } from "@/lib/promotions";

type CatalogValue = Catalog & {
  /** Singapore calendar day, or null in the prerender fallback before the request day is known. */
  today: string | null;
};

const CatalogContext = createContext<CatalogValue>({ products: [], goals: [], popularSearches: [], delivery: defaultDelivery, today: null });

function CatalogReady({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  // Sale end dates depend on today's date, which cannot be baked into the prerendered shell.
  use(io());
  const today = todaySG();
  return <CatalogContext.Provider value={{ ...catalog, today }}>{children}</CatalogContext.Provider>;
}

/** Hands the server-loaded catalogue to client components (cart, search, shop filters). */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <CatalogContext.Provider value={{ ...catalog, today: null }}>{children}</CatalogContext.Provider>
      }
    >
      <CatalogReady catalog={catalog}>{children}</CatalogReady>
    </Suspense>
  );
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
