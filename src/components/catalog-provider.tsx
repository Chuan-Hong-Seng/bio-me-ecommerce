"use client";

import { createContext, useContext, useMemo } from "react";
import type { Catalog } from "@/lib/catalog";
import { defaultDelivery } from "@/lib/delivery-rules";
import type { Product } from "@/lib/products";

const CatalogContext = createContext<Catalog>({ products: [], goals: [], popularSearches: [], delivery: defaultDelivery });

/** Hands the server-loaded catalogue to client components (cart, search, shop filters). */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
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
