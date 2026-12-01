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
        <h1 className="font-display text-4xl font-bold text-wine md:text-5xl">{current ? current.label : "Shop all"}</h1>
        <p className="text-muted">{current ? current.blurb : "The full BioMe Daily Collection."}</p>
      </div>
      <nav aria-label="Filter by goal" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {chips.map((c) => {
          const on = c.id === goal;
          return (
            <Link
              key={c.label}
              href={c.id ? `/shop?goal=${c.id}` : "/shop"}
              aria-current={on ? "page" : undefined}
              className={`press h-10 shrink-0 rounded-pill px-4 text-sm font-semibold leading-10 ${on ? "bg-berry text-white" : "border border-line bg-white text-ink-soft hover:border-rose"}`}
            >
              {c.label}
            </Link>
          );
        })}
        <span className="ml-auto hidden shrink-0 self-center text-sm text-muted sm:block">
          {list.length} {list.length === 1 ? "product" : "products"}
        </span>
      </nav>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3">
        {list.map((p, i) => (
          <ProductCard key={p.slug} product={p} priority={i < 3} />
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
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 pb-20 pt-8 sm:px-6 md:pt-12">
      <Suspense fallback={<ShopGrid goal={null} />}>
        <FilteredGrid searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
