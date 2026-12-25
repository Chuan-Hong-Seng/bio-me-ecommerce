import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopBrowser } from "@/components/shop-browser";
import { getCatalog } from "@/lib/catalog";
import { emptyFilters } from "@/lib/search";

/** One page per category (/shop/beauty), with its own title, heading and address. */
export async function generateStaticParams() {
  const params = (await getCatalog()).goals.map((g) => ({ category: g.id }));
  // Cache Components needs at least one entry; an unknown one renders the 404 page.
  return params.length ? params : [{ category: "coming-soon" }];
}

export async function generateMetadata(props: PageProps<"/shop/[category]">): Promise<Metadata> {
  const { category } = await props.params;
  const goal = (await getCatalog()).goals.find((g) => g.id === category);
  if (!goal) return {};
  const title = `${goal.label} Supplements in Singapore`;
  const description = goal.blurb?.trim() || `Shop BioMe ${goal.label.toLowerCase()} gummies and supplements, delivered across Singapore.`;
  return {
    title,
    description,
    alternates: { canonical: `/shop/${goal.id}` },
    openGraph: { title: `${title} | BioMe Wellness`, description, url: `/shop/${goal.id}` },
  };
}

export default async function CategoryPage(props: PageProps<"/shop/[category]">) {
  const { category } = await props.params;
  if (!(await getCatalog()).goals.some((g) => g.id === category)) notFound();
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-24 pt-8 md:px-6 md:pt-12">
      {/* Rendered in full at build time: one heading and only this category's products in the HTML. */}
      <ShopBrowser key={category} initial={{ ...emptyFilters, goal: [category] }} />
    </main>
  );
}
