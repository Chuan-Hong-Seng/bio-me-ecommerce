import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertTriangle, ArrowRight, BadgeCheck, Check, ChevronRight, Clock, Minus, Plus, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { AddToCartPanel } from "@/components/add-to-cart";
import { DietaryBadges } from "@/components/dietary-badges";
import { ProductCertificates } from "@/components/product-certificates";
import { ProductGallery } from "@/components/product-gallery";
import { ProductShare } from "@/components/product-share";
import { siteOrigin } from "@/lib/site-url";
import { ProductRow } from "@/components/product-row";
import { getCatalog } from "@/lib/catalog";
import { tintClass } from "@/lib/products";
import { PriceTag } from "@/components/price-tag";
import { ProductSaleBadge } from "@/components/product-sale-badge";
import { WishlistButton } from "@/components/wishlist-button";
import { pricing } from "@/lib/promotions";
import { saleToday } from "@/lib/sale-today";
import { JsonLd } from "@/components/json-ld";
import type { Product } from "@/lib/products";
import { formatPrice, store } from "@/lib/store-config";

/** How many days one pack lasts, from "30 servings" in the size or "chew 2 gummies" in the directions. Null when we can't tell. */
function daysPerPack(p: Product): number | null {
  const servings = p.size.match(/(\d+)\s*servings/i);
  if (servings) return Number(servings[1]);
  const count = p.size.match(/(\d+)\s*gumm/i);
  const dose = p.howToUse?.match(/(\d+)\s*gumm/i);
  return count && dose && Number(dose[1]) > 0 ? Math.floor(Number(count[1]) / Number(dose[1])) : null;
}

function productUrl(slug: string) {
  return new URL(`/products/${encodeURIComponent(slug)}`, siteOrigin()).href;
}

/** Product and breadcrumb data so search results can show price, stock and the category path. */
async function ProductLd({ p }: { p: Product }) {
  const url = productUrl(p.slug);
  const origin = siteOrigin();
  const { current, sale } = pricing(p, await saleToday());
  const images = [...new Set([p.images.card, ...p.images.gallery])].filter(Boolean).map((src) => new URL(src, origin).href);
  const product: Record<string, unknown> = {
    "@type": "Product",
    "@id": `${url}#product`,
    name: p.name,
    description: p.tagline.trim() || p.promise.trim() || p.name,
    image: images,
    sku: p.slug,
    brand: { "@type": "Brand", name: "BioMe" },
    category: p.goalLabel,
    url,
  };
  if (current !== null) {
    product.offers = {
      "@type": "Offer",
      url,
      price: current.toFixed(2),
      priceCurrency: store.currency,
      availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      ...(sale?.endsOn ? { priceValidUntil: sale.endsOn } : {}),
      seller: { "@type": "Organization", name: "BioMe Wellness" },
    };
  }
  const crumbs = [
    ["Home", "/"],
    ["Shop", "/shop"],
    [p.goalLabel, `/shop/${p.goal}`],
    [p.name, `/products/${encodeURIComponent(p.slug)}`],
  ];
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          product,
          { "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: new URL(path, origin).href })) },
        ],
      }}
    />
  );
}

export async function generateStaticParams() {
  // Products added later render on first visit.
  const params = (await getCatalog()).products.map((p) => ({ slug: p.slug }));
  // Cache Components needs at least one entry; with an empty catalogue this one renders the 404 page.
  return params.length ? params : [{ slug: "coming-soon" }];
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = (await getCatalog()).products.find((x) => x.slug === slug);
  if (!p) return {};
  const url = productUrl(p.slug);
  const lead = p.tagline.trim() || p.promise.trim();
  const facts = [p.size, p.flavour && `${p.flavour} flavour`, ...p.dietary.slice(0, 2)].filter(Boolean).join(", ");
  const description = `BioMe ${p.name}${lead ? `: ${lead.replace(/\.?$/, ".")}` : "."} ${facts ? `${facts}. ` : ""}Delivered in Singapore.`;
  const images = [{ url: new URL(p.images.card, url).href, alt: p.name }];

  // e.g. "Magnesium Glycinate Gummies in Singapore — Zero Sugar · BioMe Wellness"
  const zeroSugar = p.dietary.some((d) => /zero sugar/i.test(d));
  return {
    title: `${p.name} in Singapore${zeroSugar ? " — Zero Sugar" : ""}`,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: "BioMe Wellness", url, title: p.name, description, images },
    twitter: { card: "summary_large_image", title: p.name, description, images },
  };
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const { products, delivery } = await getCatalog();
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();

  const related = products.filter((x) => x.slug !== p.slug && x.goal === p.goal).concat(products.filter((x) => x.goal !== p.goal));

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-4 pb-16 md:gap-16 md:px-6 md:pt-8 md:pb-24">
      <Suspense fallback={null}>
        <ProductLd p={p} />
      </Suspense>
      <nav aria-label="Breadcrumb" className="-mb-7 flex flex-wrap items-center gap-1.5 text-xs text-muted md:-mb-10 md:text-[13px]">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-faint" aria-hidden />
        <Link href="/shop" className="hover:text-ink">
          Shop
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-faint" aria-hidden />
        <Link href={`/shop/${p.goal}`} className="hover:text-ink">
          {p.goalLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-faint" aria-hidden />
        <span className="text-ink">{p.name}</span>
      </nav>

      <section className="grid gap-5 md:gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <ProductGallery images={p.images.gallery} name={p.name} tint={tintClass[p.accent]} />

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-xs font-semibold tracking-[0.16em] text-berry">NO. {p.collectionNo}</span>
            <span aria-hidden className="h-1 w-1 rounded-full bg-faint" />
            <Link href={`/shop/${p.goal}`} className="font-display text-xs font-semibold tracking-[0.16em] text-ink-soft hover:text-berry">
              {p.goalLabel.toUpperCase()}
            </Link>
          </div>
          <h1 className="mt-2 font-serif text-[26px] md:mt-3 font-medium leading-[1.05] tracking-[-0.02em] text-ink md:text-[42px]">{p.name}</h1>
          <p className="mt-1.5 text-[14px] text-ink-soft md:mt-2 md:text-lg">{p.tagline}</p>

          <div className="mt-4 flex flex-wrap items-center gap-3 md:mt-5">
            <PriceTag product={p} size="page" />
            <ProductSaleBadge product={p} />
          </div>
          <p className="mt-2.5 flex items-center gap-2 text-[13px] text-ink-soft">
            <span aria-hidden className={`size-2 rounded-full ${p.inStock ? "bg-success" : "bg-danger"}`} />
            <span className={p.inStock ? "font-medium text-success" : "font-medium text-danger"}>{p.inStock ? "In stock" : "Out of stock"}</span>
            {p.inStock && (p.deliveryTime || delivery.eta) && <span>· Singapore delivery {p.deliveryTime || delivery.eta}</span>}
          </p>

          <ul className="mt-4 flex flex-wrap gap-1.5 text-xs text-ink-soft md:mt-5 md:gap-2 md:text-[13px]">
            {[p.format, p.size, `${p.flavour} flavour`].filter(Boolean).map((t) => (
              <li key={t} className="rounded-pill border border-line bg-white px-2.5 py-1 md:px-3 md:py-1.5">
                {t}
              </li>
            ))}
          </ul>

          {p.dietary.length > 0 && (
            <div className="mt-4">
              <DietaryBadges items={p.dietary} />
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 md:mt-6 md:pt-6">
            <AddToCartPanel product={p} daysPerPack={daysPerPack(p)} />
            <WishlistButton slug={p.slug} name={p.name} variant="full" />
            <ProductShare name={p.name} url={productUrl(p.slug)} />
          </div>

          <ul className="mt-4 grid grid-cols-3 gap-2 rounded-[20px] bg-blush-soft p-3 text-[12px] text-ink-soft md:mt-5 md:p-4 md:text-[13px]">
            {[
              { icon: Truck, title: "Delivery", text: p.deliveryTime || (delivery.fee === 0 ? "Free" : delivery.freeOver !== null ? `${formatPrice(delivery.fee)} · free over ${formatPrice(delivery.freeOver)}` : formatPrice(delivery.fee)), showOnMobile: true },
              { icon: ShieldCheck, title: "Secure checkout", text: "Card, PayNow, Apple Pay" },
              { icon: BadgeCheck, title: "Guest checkout", text: "No account needed" },
            ].map((t) => (
              <li key={t.title} className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2.5 sm:text-left">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-mint-deep md:h-9 md:w-9">
                  <t.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="font-medium text-ink">{t.title}</span>
                  <span className={`text-xs text-muted ${t.showOnMobile ? "" : "hidden sm:block"}`}>{t.text}</span>
                </span>
              </li>
            ))}
          </ul>

          <Suspense fallback={null}>
            <ProductCertificates slug={p.slug} />
          </Suspense>

          {p.highlights.length > 0 && (
            <div className="mt-6 md:mt-8">
              <h2 className="text-[12px] font-semibold tracking-[0.12em] text-ink uppercase">Why you&apos;ll love it</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 md:gap-2.5">
                {p.highlights.map((h) => (
                  <li key={h.title} className="flex gap-3 rounded-2xl border border-line bg-white p-3 md:p-4">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tintClass[p.accent]} text-wine`}>
                      <Sparkles className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-display text-sm font-semibold text-ink">{h.title}</span>
                      <span className="text-[13px] leading-relaxed text-ink-soft">{h.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6 border-t border-line md:mt-8">
            {[
              p.howToUse && { icon: Clock, title: "How to use", body: <p>{p.howToUse}</p> },
              p.certifications.length > 0 && {
                icon: BadgeCheck,
                title: "Quality and certifications",
                body: (
                  <ul className="flex flex-wrap gap-2">
                    {p.certifications.map((c) => (
                      <li key={c} className="inline-flex items-center gap-1.5 rounded-pill bg-blush-soft px-3 py-1.5 text-[13px] text-ink">
                        <Check className="h-3.5 w-3.5 text-mint-deep" strokeWidth={2.5} aria-hidden />
                        {c}
                      </li>
                    ))}
                  </ul>
                ),
              },
              p.contains && { icon: AlertTriangle, title: "Allergens", body: <p>Contains {p.contains.toLowerCase()}.</p> },
            ]
              .filter((x): x is { icon: typeof Clock; title: string; body: React.JSX.Element } => !!x)
              .map((d, i) => (
                <details key={d.title} open={i === 0} className="group/acc border-b border-line">
                  <summary className="flex cursor-pointer list-none items-center gap-3 py-4 [&::-webkit-details-marker]:hidden">
                    <d.icon className={`h-4 w-4 shrink-0 ${d.title === "Allergens" ? "text-danger" : "text-berry"}`} strokeWidth={1.8} aria-hidden />
                    <span className="flex-1 font-display text-[15px] font-medium text-ink">{d.title}</span>
                    <Plus className="h-4 w-4 text-ink-soft group-open/acc:hidden" strokeWidth={1.75} aria-hidden />
                    <Minus className="hidden h-4 w-4 text-ink-soft group-open/acc:block" strokeWidth={1.75} aria-hidden />
                  </summary>
                  <div className="pb-5 pl-7 text-[14px] leading-relaxed text-ink-soft">{d.body}</div>
                </details>
              ))}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-faint">
            Food supplements should not replace a varied, balanced diet. Speak to your doctor before use if you are pregnant, nursing or taking medication.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4 md:gap-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-[26px] font-medium leading-none tracking-[-0.01em] text-ink md:text-[36px]">You may also like</h2>
          <Link href="/shop" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline decoration-line decoration-2 underline-offset-[6px] hover:text-berry hover:decoration-berry">
            Shop all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <ProductRow products={related} />
      </section>
    </main>
  );
}
