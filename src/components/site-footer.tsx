import Link from "next/link";
import { goals } from "@/lib/products";
import { store } from "@/lib/store-config";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-wine text-white/80">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Wordmark tone="light" />
          <p className="font-display text-xl italic text-white">{store.tagline}</p>
          <p className="max-w-[340px] text-sm leading-relaxed">Premium quality supplements, USA formulation. Zero sugar, vegan gummies for every day.</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-white/55">SHOP</p>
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
          <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-white/55">WE ACCEPT</p>
          <ul className="flex flex-col gap-2 text-sm">
            {store.paymentMethods.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1200px] px-4 py-5 text-xs text-white/55 sm:px-6">
          © 2026 BioMe Wellness. These products are food supplements and are not intended to diagnose, treat, cure or prevent any disease.
        </p>
      </div>
    </footer>
  );
}
