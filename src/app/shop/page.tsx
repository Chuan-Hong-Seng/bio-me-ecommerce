import { Suspense } from "react";
import type { Metadata } from "next";
import { ShopBrowser } from "@/components/shop-browser";
import { emptyFilters, filtersToQuery, parseFilters } from "@/lib/search";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Search and filter BioMe gummies and marine collagen by goal, format, flavour and dietary needs.",
};

async function ShopForRequest({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const initial = parseFilters(await searchParams);
  // Remount when a link changes the filters (e.g. header "Sleep & calm").
  return <ShopBrowser key={filtersToQuery(initial)} initial={initial} />;
}

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-24 pt-8 md:px-6 md:pt-12">
      <Suspense fallback={<ShopBrowser initial={emptyFilters} />}>
        <ShopForRequest searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
