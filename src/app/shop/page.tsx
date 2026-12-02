import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { goals, products, type Goal } from "@/lib/products";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Shop BioMe gummies and marine collagen by goal: beauty, immunity, sleep and digestion.",
};

function ShopGrid({ goal }: { goal: Goal | null }) {
  const list = goal ? products.filter((p) => p.goal === goal) : products;
  const current = goals.find((g) => g.id === goal);
  const chips = [{ id: null, label: "All" }, ...goals.map((g) => ({ id: g.id, label: g.label }))];

  return (
    <>
      <div className="flex flex-col gap-2">
        <span className="font-display text-xs font-bold tracking-[0.14em] text-berry md:text-[15px]">BIOME DAILY COLLECTION</span>
        <h1 className="font-display text-[38px] font-black uppercase leading-[0.95] tracking-[-0.03em] text-ink md:text-[64px]">{current ? current.label : "Shop all"}</h1>
        <p className="font-display text-ink-soft md:text-lg">{current ? current.blurb : "Six wellness essentials for every you."}</p>
      </div>
      <nav aria-label="Filter by goal" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {chips.map((c) => {
          const on = c.id === goal;
          return (
            <Link
              key={c.label}
              href={c.id ? `/shop?goal=${c.id}` : "/shop"}
              aria-current={on ? "page" : undefined}
              className={`press flex h-11 shrink-0 items-center rounded-pill border-2 px-5 font-display text-sm font-extrabold tracking-[0.06em] ${
                on ? "border-wine bg-sun text-wine" : "border-line bg-white text-ink-soft hover:border-wine"
              }`}
            >
              {c.label.toUpperCase()}
            </Link>
          );
        })}
        <span className="ml-auto hidden shrink-0 self-center text-sm text-muted sm:block">
          {list.length} {list.length === 1 ? "product" : "products"}
        </span>
      </nav>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((p, i) => (
          <ProductCard key={p.slug} product={p} priority={i < 4} className="rounded-[24px] border-2 border-wine/10" />
        ))}
      </div>
    </>
  );
}

async function FilteredGrid({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const { goal } = await searchParams;
  const valid = goals.some((g) => g.id === goal) ? (goal as Goal) : null;
  return <ShopGrid goal={valid} />;
}

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 pb-24 pt-8 md:px-6 md:pt-12">
      <Suspense fallback={<ShopGrid goal={null} />}>
        <FilteredGrid searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
