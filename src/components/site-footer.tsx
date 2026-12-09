import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { getCatalog } from "@/lib/catalog";
import { store } from "@/lib/store-config";

export async function SiteFooter() {
  const { goals } = await getCatalog();
  return (
    <footer className="relative mt-auto overflow-hidden bg-wine text-white/75">
      <BrandMark className="pointer-events-none absolute -right-16 top-10 w-[320px] text-white/[0.04] md:-right-10 md:w-[560px]" />

      {/* Brand statement */}
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-6 border-b border-white/10 px-4 py-14 md:flex-row md:items-end md:justify-between md:px-6 md:py-20">
        <p className="font-serif text-[34px] font-medium leading-[1.05] tracking-[-0.02em] text-white md:text-[64px]">
          Better Bio.
          <br />
          <span className="text-highlight">Better Me.</span>
        </p>
        <Link
          href="/shop"
          className="press inline-flex h-12 w-fit items-center gap-3 rounded-pill bg-white px-7 text-sm font-medium tracking-[0.08em] text-wine hover:bg-highlight"
        >
          SHOP THE RANGE <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      <div className="relative mx-auto grid max-w-[1440px] gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div className="flex flex-col gap-4">
          <Image src="/images/brand/logo-light.png" alt="BioMe wellness" width={1140} height={565} className="h-16 w-auto self-start md:h-20" />
          <p className="max-w-[340px] text-sm leading-relaxed">
            Premium quality supplements, USA formulation. Zero sugar, vegan gummies for every day, and for every body.
          </p>
        </div>
        <div>
          <p className="mb-3 font-display text-xs font-semibold tracking-[0.18em] text-highlight">SHOP</p>
          <ul className="flex flex-col gap-2 text-sm">
            <li>
              <Link href="/shop" className="hover:text-white">
                Shop all
              </Link>
            </li>
            {goals.map((g) => (
              <li key={g.id}>
                <Link href={`/shop?goal=${g.id}`} className="hover:text-white">
                  {g.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 font-display text-xs font-semibold tracking-[0.18em] text-highlight">WE ACCEPT</p>
          <ul className="flex flex-col gap-2 text-sm">
            {store.paymentMethods.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <p className="mx-auto max-w-[1440px] px-4 py-5 pb-24 text-xs text-white/50 md:px-6">
          © 2026 BioMe Wellness. These products are food supplements and are not intended to diagnose, treat, cure or prevent any disease.
        </p>
      </div>
    </footer>
  );
}
