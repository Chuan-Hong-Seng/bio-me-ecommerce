import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, BadgeCheck, Clock } from "lucide-react";
import { AddToCartPanel } from "@/components/add-to-cart";
import { DietaryBadges } from "@/components/dietary-badges";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { getProduct, goalLabel, products } from "@/lib/products";
import { formatPrice } from "@/lib/store-config";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const p = getProduct((await props.params).slug);
  if (!p) return {};
  return { title: p.name, description: `${p.tagline} ${p.size}, ${p.flavour.toLowerCase()} flavour.` };
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const p = getProduct((await props.params).slug);
  if (!p) notFound();

  const related = products.filter((x) => x.slug !== p.slug && x.goal === p.goal).concat(products.filter((x) => x.goal !== p.goal)).slice(0, 3);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-16 px-4 pb-20 pt-6 sm:px-6 md:pt-10">
      <nav aria-label="Breadcrumb" className="-mb-10 flex flex-wrap gap-2 text-sm text-muted">
        <Link href="/" className="hover:text-berry">
          Home
        </Link>
        <span>/</span>
        <Link href={`/shop?goal=${p.goal}`} className="hover:text-berry">
          {goalLabel(p.goal)}
        </Link>
        <span>/</span>
        <span className="text-ink">{p.name}</span>
      </nav>

      <section className="grid gap-8 md:grid-cols-[1.05fr_1fr] md:gap-12">
        <ProductGallery images={p.images.gallery} name={p.name} />

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-semibold tracking-[0.16em] text-rose">
              BIOME DAILY COLLECTION · {p.collectionNo}
            </span>
            <h1 className="font-display text-4xl font-bold leading-tight text-wine md:text-[46px]">{p.name}</h1>
            <p className="text-lg text-ink-soft">{p.tagline}</p>
            <p className="text-2xl font-semibold text-ink">{formatPrice(p.price)}</p>
            <p className="text-sm text-muted">
              {p.size} · {p.flavour} flavour
            </p>
          </div>

          <AddToCartPanel slug={p.slug} name={p.name} />

          {p.dietary.length > 0 && <DietaryBadges items={p.dietary} />}

          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {p.highlights.map((h) => (
              <li key={h.title} className="flex flex-col gap-1 rounded-2xl bg-blush-soft p-4">
                <span className="font-semibold text-wine">{h.title}</span>
                <span className="text-sm leading-relaxed text-muted">{h.text}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col divide-y divide-line-soft rounded-2xl border border-line bg-white">
            {p.howToUse && (
              <p className="flex gap-3 p-4 text-sm">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-berry" aria-hidden />
                <span>
                  <b className="font-semibold text-wine">How to use.</b> {p.howToUse}
                </span>
              </p>
            )}
            <p className="flex gap-3 p-4 text-sm">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-berry" aria-hidden />
              <span>
                <b className="font-semibold text-wine">Quality.</b> {p.certifications.join(" · ")}
              </span>
            </p>
            {p.contains && (
              <p className="flex gap-3 p-4 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
                <span>
                  <b className="font-semibold text-wine">Allergens.</b> Contains {p.contains.toLowerCase()}.
                </span>
              </p>
            )}
          </div>
          <p className="text-xs leading-relaxed text-faint">
            Food supplements should not replace a varied, balanced diet. Speak to your doctor before use if you are pregnant, nursing or taking medication.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="font-display text-3xl font-bold text-wine">You may also like</h2>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3">
          {related.map((r) => (
            <ProductCard key={r.slug} product={r} />
          ))}
        </div>
      </section>
    </main>
  );
}
