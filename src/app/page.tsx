import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, QrCode, Truck } from "lucide-react";
import { DietaryBadges } from "@/components/dietary-badges";
import { HeroCarousel, type HeroSlide } from "@/components/hero-carousel";
import { ProductRow } from "@/components/product-row";
import { goals, products } from "@/lib/products";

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
    img: "/images/lifestyle/collagen-drink.jpg",
    label: "NEW LAUNCH",
    badge: ["10,000", "MG", "COLLAGEN"],
    eyebrow: "MARINE COLLAGEN POWDER",
    title: "Beauty from within.",
    sub: "STRAWBERRY · 28 SERVINGS",
  },
  {
    href: "/products/melatonin-gummies",
    img: "/images/scenes/melatonin-2.jpg",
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
    <div className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-4 md:mb-8">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="font-display text-xs font-bold tracking-[0.14em] text-berry md:text-[15px]">{eyebrow}</span>
        <h2 className="font-display text-[34px] font-black uppercase leading-[0.95] tracking-[-0.03em] text-ink md:text-[64px]">{title}</h2>
        {sub && <p className="hidden font-display text-sm font-medium tracking-[0.04em] text-ink-soft md:block md:text-lg">{sub}</p>}
      </div>
      {cta && (
        <Link href={cta.href} className="press inline-flex h-12 items-center gap-3 rounded-pill bg-ink px-7 font-display text-sm font-bold tracking-[0.1em] text-white hover:bg-berry md:h-16 md:px-10 md:text-base">
          {cta.label.toUpperCase()} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex flex-col gap-16 pb-24 md:gap-24">
      <HeroCarousel slides={slides} />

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
            <Link key={g.id} href={`/shop?goal=${g.id}`} className="group relative aspect-[4/5] overflow-hidden rounded-[24px] border-2 border-wine/10 bg-blush">
              <Image src={goalImage[g.id]} alt="" fill sizes="(min-width: 768px) 340px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
              <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(63,15,33,0)_50%,rgba(63,15,33,0.8)_100%)]" />
              <span className="absolute inset-x-3 bottom-3 flex flex-col items-start gap-1.5 md:inset-x-5 md:bottom-5">
                <span className={`rounded-pill border-2 border-wine px-3 py-1 font-display text-xs font-extrabold tracking-[0.08em] text-wine md:px-4 md:py-1.5 md:text-sm ${goalPill[g.id]}`}>
                  {g.label.toUpperCase()}
                </span>
                <span className="font-display text-sm font-semibold text-white md:text-base">{g.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1440px] px-4 md:px-6">
        <div className="grid overflow-hidden rounded-[32px] bg-wine md:grid-cols-2">
          <div className="relative aspect-square md:aspect-auto md:min-h-[520px]">
            <Image src="/images/lifestyle/collagen-drink.jpg" alt="A woman enjoying a strawberry collagen drink" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center gap-5 p-6 text-white md:p-14">
            <span className="w-fit rounded-pill bg-sun px-3.5 py-1.5 font-display text-xs font-extrabold tracking-[0.1em] text-wine">WHY BIOME</span>
            <h2 className="font-display text-[34px] font-black uppercase leading-[0.95] tracking-[-0.03em] md:text-[56px]">
              Clean gummies.
              <br />
              <span className="text-[#f7b6c9]">Real nutrients.</span>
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
            { icon: QrCode, title: "Mobile wallet or transfer", text: "Scan a QR code or pay by bank transfer, then upload your receipt.", bg: "bg-tint-berry" },
            { icon: Banknote, title: "Cash on delivery", text: "Pay when your order arrives at your door.", bg: "bg-tint-gold" },
            { icon: Truck, title: "We confirm every order", text: "Our team checks your order and lets you know when it ships.", bg: "bg-tint-sky" },
          ].map((s) => (
            <div key={s.title} className={`flex gap-4 rounded-[24px] border-2 border-wine/10 p-5 md:p-6 ${s.bg}`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-wine bg-white text-wine">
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
