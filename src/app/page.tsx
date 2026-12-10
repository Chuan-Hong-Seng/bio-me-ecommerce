import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, CreditCard, QrCode, Truck } from "lucide-react";
import { BrandEyebrow, BrandMark } from "@/components/brand-mark";
import { DietaryBadges } from "@/components/dietary-badges";
import { HeroCarousel, type HeroSlide } from "@/components/hero-carousel";
import { ProductRow } from "@/components/product-row";
import { getCatalog } from "@/lib/catalog";
import { brand } from "@/lib/store-config";

const slides: HeroSlide[] = [
  {
    href: "/products/hair-health-gummies",
    img: "/images/lifestyle/hair-model.jpg",
    label: "BESTSELLER",
    badge: ["ZERO", "SUGAR"],
    eyebrow: "HAIR HEALTH GUMMIES",
    title: "Healthier hair. More you.",
    sub: "BIOTIN · SILICA · ZINC",
  },
  {
    href: "/products/vitamin-c-zinc-elderberry-gummies",
    img: "/images/lifestyle/vitamin-c-run.jpg",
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
    img: "/images/scenes/magnesium.jpg",
    eyebrow: "MAGNESIUM GLYCINATE",
    title: "Relax. Recharge.",
    sub: "250 MG MAGNESIUM · VITAMIN D3",
  },
  {
    href: "/products/digestive-enzyme-gummies",
    img: "/images/scenes/digestive-enzyme.jpg",
    badge: ["4", "ENZYMES"],
    eyebrow: "DIGESTIVE ENZYME GUMMIES",
    title: "Happy digestion. A lighter you.",
    sub: "4 ENZYMES · PREBIOTIC FIBRE",
  },
];

const goalImage: Record<string, string> = {
  beauty: "/images/lifestyle/hair-health-ad.jpg",
  immunity: "/images/lifestyle/vitamin-c-run.jpg",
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

/** Brand story: what the name means, told plainly. */
function BrandStory() {
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
      <div className="relative overflow-hidden rounded-[28px] border border-wine/10 bg-tint-berry px-4 pt-4 pb-7 sm:px-5 sm:py-8 md:rounded-[32px] md:px-12 md:py-14">
        <BrandMark className="pointer-events-none absolute -top-16 -right-14 hidden w-[320px] text-wine/[0.04] lg:block" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="relative">
            <div className="relative aspect-[16/9] overflow-hidden rounded-[20px] bg-blush shadow-lift ring-4 ring-white md:rounded-[24px]">
              <Image src="/images/banners/range.jpg" alt="The BioMe daily essentials: hair, sleep, skin and immunity" fill sizes="(min-width: 1024px) 700px, 100vw" className="object-cover" />
            </div>
            <span className="absolute -bottom-3.5 left-4 inline-flex items-center gap-2 rounded-pill border border-wine/10 bg-white px-3.5 py-1.5 font-display text-[11px] font-semibold tracking-[0.06em] text-wine shadow md:-bottom-4 md:left-8 md:px-4 md:py-2 md:text-sm">
              <span aria-hidden className="h-2 w-2 rounded-full bg-mint-deep" />6 DAILY ESSENTIALS
            </span>
          </div>

          <div className="flex flex-col pt-2 lg:pt-0">
            <BrandEyebrow>WHY WE ARE CALLED BIOME</BrandEyebrow>
            <h2 className="mt-3 font-serif text-[38px] font-medium leading-[1] tracking-[-0.03em] text-ink md:mt-4 md:text-[52px]">
              <span className="block sm:inline">Better Bio.</span> <span className="block text-berry sm:inline">Better Me.</span>
            </h2>

            {/* Phones: one compact card, word on the left. Larger screens: two cards joined by a plus. */}
            <dl className="mt-6 divide-y divide-line-soft rounded-[20px] border border-wine/10 bg-white sm:hidden">
              {brand.definitions.map((d) => (
                <div key={d.word} className="grid grid-cols-[64px_1fr] items-start gap-3 px-4 py-4">
                  <dt className="font-serif text-[30px] leading-none font-medium tracking-[-0.02em] text-ink">{d.word}</dt>
                  <dd className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-faint italic">{d.kind}</span>
                    <span className="text-[14px] leading-snug text-ink-soft">{d.meaning}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <dl className="mt-8 hidden gap-3 sm:grid sm:grid-cols-2">
              {brand.definitions.map((d, i) => (
                <div key={d.word} className="relative flex flex-col gap-2 rounded-[20px] border border-wine/10 bg-white p-5">
                  <dt className="flex items-baseline gap-2">
                    <span className="font-serif text-[34px] font-medium leading-none tracking-[-0.02em] text-ink">{d.word}</span>
                    <span className="text-xs text-faint italic">{d.kind}</span>
                  </dt>
                  <dd className="text-[14px] leading-relaxed text-ink-soft">{d.meaning}</dd>
                  {i === 0 && (
                    <span aria-hidden className="absolute top-1/2 -right-[18px] z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-berry font-display text-lg font-medium text-white sm:flex">
                      +
                    </span>
                  )}
                </div>
              ))}
            </dl>

            <p className="mt-5 max-w-[520px] text-[15px] leading-relaxed text-ink md:mt-6 md:text-[17px]">{brand.statement}</p>

            <ul className="mt-5 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap">
              {brand.facts.map((f) => (
                <li key={f} className="inline-flex items-center gap-1.5 rounded-pill border border-wine/10 bg-white/70 px-3 py-1.5 text-[12.5px] text-ink-soft sm:text-[13px]">
                  <Check className="h-3.5 w-3.5 text-mint-deep" strokeWidth={2.5} aria-hidden />
                  {f}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <Link href="/shop" className="press inline-flex h-12 items-center justify-center gap-2.5 rounded-pill bg-ink px-6 font-display text-sm font-bold tracking-[0.08em] text-white hover:bg-berry">
                SHOP THE COLLECTION <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/#goals"
                className="inline-flex h-12 items-center justify-center rounded-pill border border-wine/15 bg-white text-sm font-medium text-ink transition-colors hover:border-ink sm:h-auto sm:border-0 sm:bg-transparent sm:underline sm:decoration-line sm:decoration-2 sm:underline-offset-[6px] sm:hover:text-berry sm:hover:decoration-berry"
              >
                Find your goal
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function Home() {
  const { products, goals } = await getCatalog();
  return (
    <main className="flex flex-col gap-16 pb-24 md:gap-24">
      <HeroCarousel slides={slides} />

      <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
        <Link href="/shop" className="group relative mx-auto block aspect-[16/9] w-full max-w-[1000px] overflow-hidden rounded-[28px] border border-wine/10 bg-blush shadow-lift">
          <Image
            src="/images/banners/small-gummies-singapore-day.jpg"
            alt="The BioMe range in front of the Singapore skyline: Small Gummies. Big Energy."
            fill
            sizes="(min-width: 1032px) 1000px, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
          />
          <span className="sr-only">Shop the range</span>
        </Link>
      </section>

      <BrandStory />

      <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
        <SectionHead
          eyebrow="BIOME DAILY COLLECTION · DECEMBER LAUNCH"
          title="This week at BioMe"
          sub={products.map((p) => p.name.replace(/ (Gummies|Powder)$/, "").toUpperCase()).join(" · ")}
          cta={{ href: "/shop", label: "Shop all" }}
        />
        <ProductRow products={products} />
      </section>

      <section id="goals" className="mx-auto w-full max-w-[1440px] scroll-mt-28 px-4 md:px-6">
        <SectionHead eyebrow="SHOP BY GOAL" title="What does your body need?" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {goals.map((g) => (
            <Link key={g.id} href={`/shop?goal=${g.id}`} className="group relative aspect-[4/5] overflow-hidden rounded-[24px] border border-wine/10 bg-blush">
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

      <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
        <div className="relative grid overflow-hidden rounded-[32px] bg-wine md:grid-cols-2">
          <BrandMark className="pointer-events-none absolute -bottom-10 -right-8 hidden w-[340px] text-white/[0.05] md:block" />
          <div className="relative aspect-square md:aspect-auto md:min-h-[520px]">
            <Image src="/images/lifestyle/collagen-drink.jpg" alt="A woman enjoying a strawberry collagen drink" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center gap-5 p-6 text-white md:p-14">
            <BrandEyebrow className="text-highlight">WHY BIOME</BrandEyebrow>
            <h2 className="font-serif text-[28px] font-medium leading-[1.05] tracking-[-0.01em] md:text-[44px]">
              Clean gummies.
              <br />
              <span className="text-highlight">Real nutrients.</span>
            </h2>
            <p className="max-w-[460px] leading-relaxed text-white/80">
              Our gummies are made without sugar, gelatin or gluten, and are suitable for vegans. Every product is premium quality and made to a USA formulation.
            </p>
            <DietaryBadges tone="dark" items={["Zero sugar", "Vegan", "Gelatin free", "Gluten free"]} />
            <p className="text-xs text-white/55">Marine Collagen Powder contains fish.</p>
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
