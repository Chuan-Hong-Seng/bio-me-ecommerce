import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, QrCode, Truck } from "lucide-react";
import { DietaryBadges } from "@/components/dietary-badges";
import { ProductCard } from "@/components/product-card";
import { goals, products } from "@/lib/products";
import { store } from "@/lib/store-config";

const goalImage: Record<string, string> = {
  beauty: "/images/lifestyle/hair-model.jpg",
  immunity: "/images/lifestyle/vitamin-c-run.jpg",
  sleep: "/images/scenes/melatonin-2.jpg",
  digestion: "/images/scenes/digestive-enzyme.jpg",
};

export default function Home() {
  return (
    <main className="flex flex-col gap-16 pb-20 md:gap-24">
      {/* Hero */}
      <section className="bg-[linear-gradient(180deg,var(--color-blush)_0%,var(--color-paper)_100%)]">
        <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-4 pb-10 pt-8 sm:px-6 md:grid-cols-[1fr_1.15fr] md:gap-12 md:pb-16 md:pt-14">
          <div className="flex flex-col items-start gap-5">
            <span className="rounded-pill bg-white px-3.5 py-1.5 text-xs font-semibold tracking-[0.16em] text-berry">BIOME DAILY COLLECTION</span>
            <h1 className="font-display text-[44px] font-bold leading-[1.02] tracking-[-0.02em] text-wine md:text-[64px]">
              Better Bio.
              <br />
              <span className="italic text-berry">Better Me.</span>
            </h1>
            <p className="max-w-[440px] text-base leading-relaxed text-ink-soft md:text-lg">
              Six wellness essentials for every you. Zero sugar, vegan gummies and marine collagen, made to a USA formulation.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="press inline-flex h-[52px] items-center gap-2 rounded-pill bg-berry px-7 font-semibold text-white shadow-[0_10px_24px_rgba(163,33,74,0.28)] hover:bg-berry-deep"
              >
                Shop the collection <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="#goals" className="press inline-flex h-[52px] items-center rounded-pill border border-line bg-white px-6 font-semibold text-wine hover:border-rose">
                Shop by goal
              </Link>
            </div>
          </div>
          <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] shadow-lift">
            <Image
              src="/images/banners/range.jpg"
              alt="The BioMe range: digestive enzyme, hair health, vitamin C, marine collagen, magnesium and melatonin"
              fill
              priority
              sizes="(min-width: 768px) 620px, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Shop by goal */}
      <section id="goals" className="mx-auto w-full max-w-[1200px] scroll-mt-28 px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-1.5">
          <span className="text-xs font-semibold tracking-[0.18em] text-rose">SHOP BY GOAL</span>
          <h2 className="font-display text-3xl font-bold text-wine md:text-4xl">What does your body need?</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {goals.map((g) => (
            <Link key={g.id} href={`/shop?goal=${g.id}`} className="group relative aspect-[4/5] overflow-hidden rounded-card bg-blush">
              <Image src={goalImage[g.id]} alt="" fill sizes="(min-width: 768px) 280px, 45vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
              <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(63,15,33,0)_45%,rgba(63,15,33,0.78)_100%)]" />
              <span className="absolute inset-x-4 bottom-4 flex flex-col text-white">
                <span className="font-display text-2xl font-bold">{g.label}</span>
                <span className="text-sm text-white/80">{g.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Collection */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-[0.18em] text-rose">THE COLLECTION</span>
            <h2 className="font-display text-3xl font-bold text-wine md:text-4xl">Wellness essentials</h2>
          </div>
          <Link href="/shop" className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-berry hover:text-wine">
            Shop all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3">
          {products.map((p, i) => (
            <ProductCard key={p.slug} product={p} priority={i < 3} />
          ))}
        </div>
      </section>

      {/* Promise band */}
      <section className="bg-wine">
        <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-4 py-14 sm:px-6 md:grid-cols-2 md:py-20">
          <div className="relative aspect-square overflow-hidden rounded-[28px] md:max-w-[480px]">
            <Image src="/images/lifestyle/collagen-drink.jpg" alt="A woman enjoying a strawberry collagen drink" fill sizes="(min-width: 768px) 480px, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col gap-5 text-white">
            <span className="text-xs font-semibold tracking-[0.18em] text-white/60">WHY BIOME</span>
            <h2 className="font-display text-3xl font-bold leading-tight md:text-[44px]">
              Clean gummies. <span className="italic text-[#f3b6c8]">Real nutrients.</span>
            </h2>
            <p className="max-w-[460px] leading-relaxed text-white/80">
              Our gummies are made without sugar, gelatin or gluten, and are suitable for vegans. Every product is premium quality and made to a USA formulation.
            </p>
            <DietaryBadges tone="dark" items={["Zero sugar", "Vegan", "Gelatin free", "Gluten free"]} />
            <p className="text-xs text-white/55">Marine Collagen Powder contains fish.</p>
          </div>
        </div>
      </section>

      {/* Ordering */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { icon: QrCode, title: "Pay by mobile wallet", text: "Scan a QR code or pay by bank transfer, then upload your receipt." },
            { icon: Banknote, title: "Or cash on delivery", text: "Pay when your order arrives at your door." },
            { icon: Truck, title: "We confirm every order", text: "Our team checks your order and lets you know when it ships." },
          ].map((s) => (
            <div key={s.title} className="flex gap-4 rounded-card bg-blush-soft p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-berry">
                <s.icon className="h-5 w-5" strokeWidth={1.8} aria-hidden />
              </span>
              <span className="flex flex-col gap-1">
                <span className="font-semibold text-wine">{s.title}</span>
                <span className="text-sm leading-relaxed text-muted">{s.text}</span>
              </span>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center font-display text-lg italic text-rose">{store.tagline}</p>
      </section>
    </main>
  );
}
