import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, BadgeCheck, Leaf, Lock, ShieldCheck, Truck } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { getCatalog } from "@/lib/catalog";
import { formatPrice, store } from "@/lib/store-config";

const promises = [
  { icon: Truck, title: `Singapore delivery · ${formatPrice(store.deliveryFee)}`, sub: "Island-wide in Singapore" },
  { icon: Leaf, title: "Zero sugar, vegan", sub: "Gelatin and gluten free" },
  { icon: BadgeCheck, title: "USA formulation", sub: "Premium quality ingredients" },
  { icon: ShieldCheck, title: "Secure checkout", sub: "Card, PayNow and wallets" },
];

const helpLinks = [
  { href: "/account", label: "My account" },
  { href: "/account/orders", label: "Track my order" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/cart", label: "Cart" },
];

export async function SiteFooter() {
  const { goals } = await getCatalog();
  return (
    <footer className="relative mt-auto overflow-hidden bg-wine text-white/70">
      <BrandMark className="pointer-events-none absolute -right-24 top-16 w-[300px] text-white/[0.035] md:-right-16 md:top-4 md:w-[460px]" />

      {/* Brand statement */}
      <div className="relative mx-auto flex max-w-[1440px] flex-row items-end justify-between gap-4 px-4 pb-5 pt-8 md:px-6 md:pb-8 md:pt-12">
        <div className="flex flex-col gap-2 md:gap-2.5">
          <p className="font-display text-[10px] font-semibold tracking-[0.2em] text-highlight md:text-xs md:tracking-[0.22em]">DAILY ESSENTIALS, MADE SIMPLE</p>
          <p className="font-serif text-[28px] font-medium leading-[1.02] tracking-[-0.02em] text-white md:text-[52px]">
            Better Bio.
            <br />
            <span className="text-highlight">Better Me.</span>
          </p>
        </div>
        <Link
          href="/shop"
          className="press group inline-flex h-10 w-fit shrink-0 items-center gap-2 rounded-pill bg-white px-4 font-display text-xs font-semibold md:gap-3 md:text-sm tracking-[0.08em] text-wine hover:bg-highlight md:h-[52px] md:px-8"
        >
          <span>SHOP<span className="hidden sm:inline"> THE RANGE</span></span> <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>

      {/* Promise strip */}
      <div className="relative mx-auto max-w-[1440px] px-4 md:px-6">
        <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:rounded-[20px] lg:grid-cols-4">
          {promises.map(({ icon: Icon, title, sub }) => (
            <li key={title} className="flex items-center gap-2.5 bg-wine px-3 py-2.5 md:gap-3 md:px-5 md:py-4">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/[0.07] text-highlight md:h-9 md:w-9">
                <Icon className="h-3.5 w-3.5 md:h-[18px] md:w-[18px]" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-xs font-medium leading-snug text-white md:text-sm">{title}</span>
                <span className="hidden text-xs text-white/50 md:block">{sub}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Columns */}
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-6 px-4 py-6 md:grid-cols-[1.3fr_1fr_1fr_1.3fr] md:px-6 md:py-10">
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          <Image src="/images/brand/logo-light.png" alt="BioMe wellness" width={1140} height={565} className="h-10 w-auto self-start md:h-14" />
          <p className="hidden max-w-[340px] text-sm leading-relaxed md:block">
            Premium quality supplements, USA formulation. Zero sugar, vegan gummies for every day, and for every body.
          </p>
          {store.whatsapp && (
            <a
              href={`https://wa.me/${store.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center gap-2 rounded-pill border border-white/15 px-4 py-2 text-sm text-white hover:border-white/40"
            >
              Chat with us on WhatsApp <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </a>
          )}
        </div>

        <FooterColumn title="SHOP">
          <FooterLink href="/shop">Shop all</FooterLink>
          {goals.map((g) => (
            <FooterLink key={g.id} href={`/shop?goal=${g.id}`}>
              {g.label}
            </FooterLink>
          ))}
        </FooterColumn>

        <FooterColumn title="HELP">
          {helpLinks.map((l) => (
            <FooterLink key={l.label} href={l.href}>
              {l.label}
            </FooterLink>
          ))}
        </FooterColumn>

        <div className="col-span-2 md:col-span-1">
          <p className="mb-3 font-display text-[11px] font-semibold tracking-[0.2em] text-highlight md:text-xs">WE ACCEPT</p>
          <ul className="flex flex-wrap gap-2">
            {store.paymentMethods.map((m) => (
              <li key={m} className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/85">
                {m}
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-2 text-xs text-white/50">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Payments secured by Stripe
          </p>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 pb-24 pt-4 md:flex-row md:items-center md:justify-between md:px-6 md:py-4">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-white/70">© 2026 BioMe Wellness. All rights reserved.</p>
            <p className="max-w-[640px] text-[11px] leading-relaxed text-white/40">
              These products are food supplements and are not intended to diagnose, treat, cure or prevent any disease.
            </p>
          </div>
          <a href="#" className="inline-flex w-fit items-center gap-2 text-xs font-medium tracking-[0.12em] text-white/70 hover:text-white">
            BACK TO TOP
            <span className="grid h-8 w-8 place-items-center rounded-full border border-white/20">
              <ArrowUp className="h-3.5 w-3.5" aria-hidden />
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 font-display text-[11px] font-semibold tracking-[0.2em] text-highlight md:text-xs">{title}</p>
      <ul className="flex flex-col gap-2 text-sm">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="transition-colors hover:text-white">
        {children}
      </Link>
    </li>
  );
}
