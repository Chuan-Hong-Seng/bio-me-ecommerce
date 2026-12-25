import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CreditCard, QrCode, Truck } from "lucide-react";
import { BrandEyebrow, BrandMark } from "@/components/brand-mark";
import { ComingSoon, StaticHero } from "@/components/coming-soon";
import { DietaryBadges } from "@/components/dietary-badges";
import { HeroCarousel, type HeroSlide } from "@/components/hero-carousel";
import { ProductCard } from "@/components/product-card";
import { ProductRow } from "@/components/product-row";
import { getBestsellers } from "@/lib/bestsellers";
import type { Product } from "@/lib/products";
import { getCatalog } from "@/lib/catalog";
import { deliveryLine } from "@/lib/delivery-rules";
import { formatPrice } from "@/lib/store-config";
import { JsonLd } from "@/components/json-ld";
import { siteOrigin } from "@/lib/site-url";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Zero-Sugar Wellness Gummies in Singapore | BioMe Wellness" },
  description: "Zero-sugar, gelatin-free wellness gummies for beauty, immunity, sleep and digestion, plus marine collagen (contains fish). Delivered in Singapore.",
  alternates: { canonical: "/" },
};

/** Tells search engines who runs the site, so the brand can show with its logo. */
function OrganizationLd() {
  const origin = siteOrigin();
  const sameAs = [process.env.EMAIL_INSTAGRAM_URL, process.env.EMAIL_FACEBOOK_URL, process.env.EMAIL_TIKTOK_URL].filter((u): u is string => !!u && u.startsWith("https://"));
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "Organization", "@id": `${origin}/#org`, name: "BioMe Wellness", url: origin, logo: `${origin}/images/brand/logo-dark.png`, slogan: "Better Bio. Better Me.", ...(sameAs.length ? { sameAs } : {}) },
          { "@type": "WebSite", "@id": `${origin}/#website`, name: "BioMe Wellness", url: origin, publisher: { "@id": `${origin}/#org` }, inLanguage: "en-SG" },
        ],
      }}
    />
  );
}

const slides: HeroSlide[] = [
  {
    href: "/products/hair-health-gummies",
    img: "/images/lifestyle/hair-model.jpg",
    label: "BEAUTY EDIT",
    badge: ["ZERO", "SUGAR"],
    eyebrow: "HAIR HEALTH GUMMIES",
    title: "Healthier hair. More you.",
    sub: "BIOTIN · SILICA · ZINC",
  },
  {
    href: "/products/vitamin-c-zinc-elderberry-gummies",
    img: "/images/scenes/vitamin-c.jpg",
    label: "IMMUNITY EDIT",
    eyebrow: "VITAMIN C ZINC ELDERBERRY",
    title: "Daily support for a stronger you.",
    sub: "5 KEY NUTRIENTS · MIXED BERRY",
  },
  {
    href: "/products/marine-collagen-powder",
    img: "/images/products/marine-collagen-model.jpg",
    label: "NEW LAUNCH",
    badge: ["10,000", "MG", "COLLAGEN"],
    eyebrow: "MARINE COLLAGEN POWDER",
    title: "Beauty from within.",
    sub: "STRAWBERRY · 28 SERVINGS",
  },
  {
    href: "/products/melatonin-gummies",
    img: "/images/products/melatonin-sleep.jpg",
    label: "SLEEP EDIT",
    eyebrow: "MELATONIN GUMMIES",
    title: "Rest well. A better tomorrow.",
    sub: "5 MG MELATONIN · BLUEBERRY",
  },
  {
    href: "/products/magnesium-glycinate-gummies",
    img: "/images/products/magnesium-model.jpg",
    eyebrow: "MAGNESIUM GLYCINATE",
    title: "Relax. Recharge.",
    sub: "250 MG MAGNESIUM · VITAMIN D3",
  },
  {
    href: "/products/digestive-enzyme-gummies",
    img: "/images/products/digestive-enzyme-model.jpg",
    badge: ["4", "ENZYMES"],
    eyebrow: "DIGESTIVE ENZYME GUMMIES",
    title: "Happy digestion. A lighter you.",
    sub: "4 ENZYMES · PREBIOTIC FIBRE",
  },
];

const goalImage: Record<string, string> = {
  beauty: "/images/lifestyle/hair-model.jpg",
  immunity: "/images/scenes/vitamin-c.jpg",
  sleep: "/images/scenes/melatonin.jpg",
  digestion: "/images/scenes/digestive-enzyme.jpg",
};

const goalPill: Record<string, string> = {
  beauty: "bg-sun",
  immunity: "bg-coral",
  sleep: "bg-mint",
  digestion: "bg-white",
};

function SectionHead({ eyebrow, title, sub, cta }: { eyebrow: string; title: string; sub?: string; cta?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex items-end gap-x-4 gap-y-3 md:mb-8 md:flex-wrap md:gap-x-6 md:gap-y-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 md:gap-2">
        <BrandEyebrow className="max-w-full text-berry">
          <span className="truncate text-[11px] tracking-[0.12em] md:text-[13px] md:tracking-[0.16em]">
            {/* Phones show only the part before "·", e.g. "BIOME DAILY COLLECTION". */}
            {eyebrow.split(" · ")[0]}
            {eyebrow.includes(" · ") && <span className="hidden md:inline"> · {eyebrow.split(" · ").slice(1).join(" · ")}</span>}
          </span>
        </BrandEyebrow>
        <h2 className="font-serif text-[24px] leading-[1.1] font-medium tracking-[-0.01em] text-ink md:text-[48px] md:leading-[1.05]">{title}</h2>
        {sub && <p className="hidden font-display text-sm font-medium tracking-[0.04em] text-ink-soft md:block md:text-lg">{sub}</p>}
      </div>
      {cta && (
        <Link
          href={cta.href}
          className="press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill bg-ink px-4 font-display text-xs font-bold tracking-[0.08em] text-white hover:bg-berry md:h-16 md:gap-3 md:px-10 md:text-base md:tracking-[0.1em]"
        >
          {cta.label.toUpperCase()} <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** The page's one H1, with price and delivery up front, above the carousel. */
function HomeIntro({ fromPrice, delivery, hasFeatured }: { fromPrice: number | null; delivery: string; hasFeatured: boolean }) {
  return (
    <section className="mx-auto flex w-full max-w-[900px] flex-col items-center gap-3 px-4 pt-6 text-center md:gap-4 md:pt-12">
      <h1 className="font-serif text-[28px] font-medium leading-[1.08] tracking-[-0.02em] text-ink md:text-[52px]">
        Zero-sugar wellness gummies, delivered in Singapore
      </h1>
      <p className="font-display text-sm text-ink-soft md:text-lg">
        {[fromPrice !== null && `From ${formatPrice(fromPrice)}`, delivery, "Guest checkout"].filter(Boolean).join(" · ")}
      </p>
      <div className="mt-1 flex flex-wrap justify-center gap-2.5">
        <Link
          href={hasFeatured ? "#bestsellers" : "/shop"}
          className="press inline-flex h-12 items-center gap-2 rounded-pill bg-berry px-6 font-display text-sm font-medium tracking-[0.08em] text-white hover:bg-berry-deep md:h-14 md:px-8"
        >
          {hasFeatured ? "SHOP FEATURED PICKS" : "SHOP NOW"} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href="/shop" className="press hidden h-12 items-center rounded-pill border border-wine/20 sm:inline-flex bg-white px-6 font-display text-sm font-medium tracking-[0.08em] text-wine hover:border-wine md:h-14 md:px-8">
          SHOP ALL
        </Link>
      </div>
    </section>
  );
}


/** Featured products (ordered by units sold, with no ranking claims shown). */
function Bestsellers({ products }: { products: Product[] }) {
  if (!products.length) return null;
  return (
    <section id="bestsellers" className="mx-auto w-full max-w-[1440px] scroll-mt-28 px-4 md:px-6">
      <SectionHead eyebrow="FEATURED" title="Featured picks" sub="A good place to start with BioMe." cta={{ href: "/shop", label: "Shop all" }} />
      <ul className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible">
        {products.map((p) => (
          <li key={p.slug} className="flex w-[68%] shrink-0 snap-start flex-col sm:w-[42%] md:w-auto">
            <ProductCard product={p} className="flex-1 rounded-[24px] border border-wine/15 transition-shadow hover:shadow-lift" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Home() {
  const { products, goals, delivery } = await getCatalog();
  const bestsellers = await getBestsellers(products);
  // Slides only for products that are on sale now; the carousel needs a few to look right.
  // A slide links to its product's live address, which may have gained a suffix in Admin
  // (e.g. "digestive-enzyme-gummies" renamed "digestive-enzyme-gummies-berry").
  const liveSlides = slides.flatMap((s) => {
    const base = s.href.replace("/products/", "");
    const p = products.find((x) => x.slug === base) ?? products.find((x) => x.slug.startsWith(`${base}-`));
    return p ? [{ ...s, href: `/products/${p.slug}` }] : [];
  });
  const empty = products.length === 0;
  const fishProducts = products.filter((p) => /fish/i.test(p.contains ?? "")).map((p) => p.name);
  const prices = products.filter((p) => p.inStock && p.price !== null).map((p) => p.price as number);
  const fromPrice = prices.length ? Math.min(...prices) : null;
  return (
    <main className="flex flex-col gap-10 pb-16 md:gap-24 md:pb-24">
      <OrganizationLd />
      {liveSlides.length >= 3 ? (
        <div className="flex flex-col">
          <HomeIntro fromPrice={fromPrice} delivery={deliveryLine(delivery, formatPrice)} hasFeatured={bestsellers.length > 0} />
          <HeroCarousel slides={liveSlides} />
        </div>
      ) : (
        <StaticHero live={!empty} />
      )}

      {empty ? (
        <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
          <ComingSoon cta={false} />
        </section>
      ) : (
        <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
          <SectionHead
            eyebrow="BIOME DAILY COLLECTION · DECEMBER LAUNCH"
            title="This week at BioMe"
            sub={products.map((p) => p.name.replace(/ (Gummies|Powder)$/, "").toUpperCase()).join(" · ")}
            cta={{ href: "/shop", label: "Shop all" }}
          />
          <ProductRow products={products} />
        </section>
      )}

      <Bestsellers products={bestsellers} />

      {goals.length > 0 && (
      <section id="goals" className="mx-auto w-full max-w-[1440px] scroll-mt-28 px-4 md:px-6">
        <SectionHead eyebrow="SHOP BY GOAL" title="What does your body need?" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {goals.map((g) => (
            <Link key={g.id} href={`/shop/${g.id}`} className="group relative aspect-[4/5] overflow-hidden rounded-[24px] border border-wine/10 bg-blush">
              <Image src={goalImage[g.id] ?? products.find((p) => p.goal === g.id)?.images.card ?? "/images/brand/logo-card-light.jpg"} alt="" fill sizes="(min-width: 768px) 340px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
              <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,color-mix(in_oklab,var(--color-wine-deep)_80%,transparent)_100%)]" />
              <span className="absolute inset-x-3 bottom-3 flex flex-col items-start gap-1.5 md:inset-x-5 md:bottom-5">
                <span className={`rounded-pill border border-wine/15 px-3 py-1 font-display text-xs font-medium tracking-[0.08em] text-wine md:px-4 md:py-1.5 md:text-sm ${goalPill[g.id] ?? "bg-white"}`}>
                  {g.label.toUpperCase()}
                </span>
                <span className="font-display text-sm font-semibold text-white md:text-base">{g.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      )}

      <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
        <div className="relative grid overflow-hidden rounded-[32px] bg-wine md:grid-cols-[1.3fr_1fr]">
          <BrandMark className="pointer-events-none absolute -bottom-10 -right-8 hidden w-[340px] text-white/[0.05] md:block" />
          <div className="relative aspect-[16/9] md:aspect-auto md:min-h-[440px]">
            <Image
              src="/images/banners/hair-health.jpg"
              alt="BioMe Hair Health Gummies with biotin"
              fill
              sizes="(min-width: 768px) 56vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col justify-center gap-5 p-6 text-white md:p-14">
            <BrandEyebrow className="text-highlight">WHY BIOME</BrandEyebrow>
            <h2 className="font-serif text-[28px] font-medium leading-[1.05] tracking-[-0.01em] md:text-[44px]">
              Clean gummies.
              <br />
              <span className="text-highlight">Real nutrients.</span>
            </h2>
            <p className="max-w-[460px] leading-relaxed text-white/80">
              Our gummies are made without sugar, gelatin or gluten, and are suitable for vegans. Marine Collagen Powder is not vegan: it contains fish.
            </p>
            <DietaryBadges tone="dark" items={["Zero sugar", "Vegan", "Gelatin free", "Gluten free"]} />
            {fishProducts.length > 0 && <p className="text-xs text-white/55">{fishProducts.join(", ")} {fishProducts.length === 1 ? "contains" : "contain"} fish.</p>}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
        <SectionHead eyebrow="EASY ORDERING" title="Pay your way" />
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { icon: CreditCard, title: "Card, Apple Pay or Google Pay", text: "Pay securely through Stripe. Your card details never touch our site.", bg: "bg-tint-berry" },
            { icon: QrCode, title: "PayNow", text: "Scan the PayNow QR at checkout with your banking app.", bg: "bg-tint-gold" },
            { icon: Truck, title: "We confirm every order", text: "Our team checks your order and lets you know when it ships.", bg: "bg-tint-sky" },
          ].map((s) => (
            <div key={s.title} className={`flex gap-4 rounded-[24px] border border-wine/10 p-5 md:p-6 ${s.bg}`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-wine/15 bg-white text-wine">
                <s.icon className="h-5 w-5" strokeWidth={2} aria-hidden />
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-display text-lg font-bold text-ink">{s.title}</span>
                <span className="text-sm leading-relaxed text-ink-soft">{s.text}</span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
