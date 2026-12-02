import Image from "next/image";
import Link from "next/link";
import { goals } from "@/lib/products";
import { store } from "@/lib/store-config";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-wine text-white/80">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div className="flex flex-col gap-4">
          <Image src="/images/brand/logo-white.png" alt="BioMe wellness" width={1150} height={575} className="h-18 w-auto self-start md:h-24" />
          <p className="font-serif text-xl italic text-white">{store.tagline}</p>
          <p className="max-w-[340px] text-sm leading-relaxed">Premium quality supplements, USA formulation. Zero sugar, vegan gummies for every day.</p>
        </div>
        <div>
          <p className="mb-3 font-display text-sm font-bold tracking-[0.14em] text-sun">SHOP</p>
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
          <p className="mb-3 font-display text-sm font-bold tracking-[0.14em] text-sun">WE ACCEPT</p>
          <ul className="flex flex-col gap-2 text-sm">
            {store.paymentMethods.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1440px] px-4 py-5 pb-24 text-xs text-white/55 md:px-6 md:pb-5">
          © 2026 BioMe Wellness. These products are food supplements and are not intended to diagnose, treat, cure or prevent any disease.
        </p>
      </div>
    </footer>
  );
}
