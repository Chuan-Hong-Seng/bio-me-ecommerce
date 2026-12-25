import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Leaf, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { BrandEyebrow, BrandMark } from "@/components/brand-mark";

const promises = [
  { icon: Leaf, text: "Zero sugar, vegan gummies" },
  { icon: Sparkles, text: "Delivered in Singapore" },
  { icon: Truck, text: "Delivery across Singapore" },
  { icon: ShieldCheck, text: "Secure checkout" },
];

/**
 * Home hero when there are too few products for the carousel. With no products at all it
 * says the range is on its way; otherwise it points to the shop.
 */
export function StaticHero({ live }: { live: boolean }) {
  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 pt-4 md:px-6 md:pt-8">
      <div className="relative grid overflow-hidden rounded-[32px] bg-wine md:min-h-[520px] md:grid-cols-[1fr_1.15fr]">
        <BrandMark className="pointer-events-none absolute -bottom-12 -left-10 hidden w-[360px] text-white/[0.05] md:block" />
        <div className="relative z-10 order-2 flex flex-col justify-center gap-5 p-6 text-white md:order-1 md:p-14">
          <BrandEyebrow className="text-highlight">{live ? "BIOME DAILY COLLECTION" : "COMING SOON"}</BrandEyebrow>
          <h1 className="font-serif text-[34px] leading-[1.05] font-medium tracking-[-0.02em] md:text-[60px]">
            {live ? "Better Bio." : "Something good"}
            <br />
            <span className="text-highlight">{live ? "Better Me." : "is on its way."}</span>
          </h1>
          <p className="max-w-[440px] leading-relaxed text-white/80 md:text-lg">
            {live
              ? "Clean gummies and marine collagen for beauty, immunity, sleep and digestion."
              : "We’re getting the BioMe range ready for you. Clean gummies and marine collagen, delivered across Singapore."}
          </p>
          {live && (
            <Link href="/shop" className="press inline-flex h-12 w-fit items-center gap-2 rounded-pill bg-white px-7 font-display text-sm font-bold tracking-[0.08em] text-wine transition-colors hover:bg-highlight">
              SHOP THE RANGE
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
        <div className="relative order-1 aspect-[16/10] md:order-2 md:aspect-auto">
          <Image src="/images/banners/range-lineup.jpg" alt="The BioMe Wellness range" fill priority sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}

/** Shown wherever products would be listed while the catalogue is empty. */
export function ComingSoon({ cta = true }: { cta?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-6 rounded-[32px] border border-wine/10 bg-[linear-gradient(180deg,var(--color-blush-soft),var(--color-paper))] px-6 py-14 text-center md:py-20">
      <span className="flex h-24 w-24 items-center justify-center rounded-full bg-mint/60">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-berry shadow-[0_4px_16px_rgb(0_0_0/0.06)]">
          <BrandMark className="w-8" />
        </span>
      </span>
      <div className="flex flex-col items-center gap-2">
        <BrandEyebrow>NEW RANGE</BrandEyebrow>
        <h2 className="text-[26px] font-medium tracking-[-0.01em] text-ink md:text-[36px]">Our products are coming soon</h2>
        <p className="max-w-[480px] text-[15px] leading-relaxed text-ink-soft">We’re adding the BioMe range right now. Check back shortly to shop gummies and marine collagen for every goal.</p>
      </div>
      <ul className="flex flex-wrap justify-center gap-2">
        {promises.map(({ icon: Icon, text }) => (
          <li key={text} className="inline-flex h-10 items-center gap-2 rounded-pill border border-line bg-white px-4 text-[13px] font-medium text-ink">
            <Icon className="h-4 w-4 text-berry" strokeWidth={1.8} aria-hidden />
            {text}
          </li>
        ))}
      </ul>
      {cta && (
        <Link href="/" className="inline-flex h-12 items-center gap-2 rounded-pill border border-ink px-6 text-[13px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white">
          Back to home
        </Link>
      )}
    </div>
  );
}
