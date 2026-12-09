import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, BadgeCheck, Clock, Tag } from "lucide-react";
import { AddToCartPanel } from "@/components/add-to-cart";
import { DietaryBadges } from "@/components/dietary-badges";
import { ProductGallery } from "@/components/product-gallery";
import { ProductRow } from "@/components/product-row";
import { getCatalog } from "@/lib/catalog";
import { tintClass } from "@/lib/products";
import { PriceTag } from "@/components/price-tag";
import { WishlistButton } from "@/components/wishlist-button";
import { formatDay, getSale } from "@/lib/promotions";
import { store } from "@/lib/store-config";

export async function generateStaticParams() {
  // Products added later render on first visit.
  return (await getCatalog()).products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = (await getCatalog()).products.find((x) => x.slug === slug);
  if (!p) return {};
  return { title: p.name, description: `${p.tagline} ${p.size}, ${p.flavour.toLowerCase()} flavour.` };
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const { products } = await getCatalog();
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();

  const sale = getSale(p.slug);
  const related = products.filter((x) => x.slug !== p.slug && x.goal === p.goal).concat(products.filter((x) => x.goal !== p.goal));

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-16 px-3 pb-24 pt-5 md:px-6 md:pt-8">
      <section className="grid gap-6 rounded-[32px] border border-line bg-white p-3 md:p-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:p-10">
        <ProductGallery images={p.images.gallery} name={p.name} tint={tintClass[p.accent]} />

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2.5">
            <span className="inline-flex h-9 items-center rounded-pill bg-berry px-4 font-display text-xs font-medium tracking-[0.08em] text-white">
              NO. {p.collectionNo}
            </span>
            <Link
              href={`/shop?goal=${p.goal}`}
              className="press inline-flex h-9 items-center gap-1.5 rounded-pill border border-berry/40 bg-white px-4 font-display text-xs font-medium tracking-[0.08em] text-berry hover:border-berry"
            >
              SHOP {p.goalLabel.toUpperCase()} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          <div className="flex flex-col gap-5 rounded-[28px] border border-line p-5 md:p-7">
            <span className="h-1 w-14 rounded-pill bg-rose" aria-hidden />
            <div className="flex flex-col gap-2">
              <nav aria-label="Breadcrumb" className="flex flex-wrap gap-1.5 text-xs text-muted">
                <Link href="/" className="hover:text-berry">
                  Home
                </Link>
                <span>/</span>
                <Link href="/shop" className="hover:text-berry">
                  Shop
                </Link>
              </nav>
              <h1 className="font-serif text-[22px] font-medium leading-[1.2] tracking-[-0.01em] text-ink md:text-[26px]">
                [BioMe] {p.name} {p.format === "Powder" ? "300g" : ""}
              </h1>
              <p className="text-sm text-ink-soft md:text-[15px]">{p.tagline}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <PriceTag product={p} size="page" />
              {sale && (
                <p className="inline-flex w-fit items-center gap-2 rounded-pill border border-wine/15 bg-sun px-2.5 py-1 font-display text-[10.5px] font-medium tracking-[0.08em] text-wine">
                  <Tag className="h-3.5 w-3.5" aria-hidden />
                  {(sale.label ?? "Sale").toUpperCase()} · SAVE {sale.percentOff}%{sale.endsOn && ` · ENDS ${formatDay(sale.endsOn).toUpperCase()}`}
                </p>
              )}
              <p className="text-[13px] leading-relaxed text-muted">
                {p.size} · {p.flavour} flavour · Pay by {store.paymentMethods.join(", ").toLowerCase()}
              </p>
            </div>

            <AddToCartPanel slug={p.slug} name={p.name} />
            <WishlistButton slug={p.slug} name={p.name} variant="full" />

            {p.dietary.length > 0 && <DietaryBadges items={p.dietary} />}
          </div>

          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {p.highlights.map((h) => (
              <li key={h.title} className={`flex flex-col gap-1 rounded-2xl p-4 ${tintClass[p.accent]}`}>
                <span className="font-display text-sm font-semibold text-wine">{h.title}</span>
                <span className="text-[13px] leading-relaxed text-ink-soft">{h.text}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col divide-y divide-line-soft rounded-2xl border border-line">
            {p.howToUse && (
              <p className="flex gap-3 p-4 text-sm">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-berry" aria-hidden />
                <span>
                  <b className="font-display font-bold text-wine">How to use.</b> {p.howToUse}
                </span>
              </p>
            )}
            <p className="flex gap-3 p-4 text-sm">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-berry" aria-hidden />
              <span>
                <b className="font-display font-bold text-wine">Quality.</b> {p.certifications.join(" · ")}
              </span>
            </p>
            {p.contains && (
              <p className="flex gap-3 p-4 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
                <span>
                  <b className="font-display font-bold text-wine">Allergens.</b> Contains {p.contains.toLowerCase()}.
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
        <h2 className="font-serif text-[24px] font-medium leading-none tracking-[-0.01em] text-ink md:text-[32px]">You may also like</h2>
        <ProductRow products={related} />
      </section>
    </main>
  );
}
