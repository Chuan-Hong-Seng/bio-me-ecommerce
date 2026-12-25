import { Suspense } from "react";
import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { ShopBrowser } from "@/components/shop-browser";
import { getCatalog } from "@/lib/catalog";
import { emptyFilters, filtersToQuery, parseFilters } from "@/lib/search";

export const metadata: Metadata = {
  title: "Shop Zero-Sugar Wellness Gummies in Singapore",
  description: "Shop BioMe zero-sugar gummies and marine collagen in Singapore. Filter by goal (beauty, immunity, sleep, digestion), flavour and dietary needs.",
  // Filtered views (?goal=…) are the same page; point search engines at the main one.
  alternates: { canonical: "/shop" },
};

async function ShopForRequest({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const initial = parseFilters(await searchParams);
  // Remount when a link changes the filters (e.g. header "Sleep & calm").
  return <ShopBrowser key={filtersToQuery(initial)} initial={initial} />;
}

export default async function ShopPage(props: PageProps<"/shop">) {
  if ((await getCatalog()).products.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-24 pt-8 md:px-6 md:pt-12">
        <h1 className="sr-only">Shop all</h1>
        <ComingSoon />
      </main>
    );
  }
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-24 pt-8 md:px-6 md:pt-12">
      {/* The fallback is replaced once the filters load; its heading isn't an h1 so the page has only one. */}
      <Suspense fallback={<ShopBrowser initial={emptyFilters} headingTag="p" />}>
        <ShopForRequest searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
