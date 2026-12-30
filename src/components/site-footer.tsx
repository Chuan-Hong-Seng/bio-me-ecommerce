import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, BadgeCheck, Clock, Leaf, Lock, Mail, ShieldCheck, Truck } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { getCatalog } from "@/lib/catalog";
import { deliveryLine, type DeliverySettings } from "@/lib/delivery-rules";
import { company, formatPrice, social, store, support } from "@/lib/store-config";

const promises = (delivery: DeliverySettings) => [
  { icon: Truck, title: deliveryLine(delivery, formatPrice), sub: delivery.freeOver !== null && delivery.fee > 0 ? `Island-wide in Singapore · ${formatPrice(delivery.fee)} below that` : "Island-wide in Singapore" },
  { icon: Leaf, title: "Zero sugar, vegan gummies", sub: "Marine Collagen Powder contains fish" },
  { icon: BadgeCheck, title: "Guest checkout", sub: "No account needed to order" },
  { icon: ShieldCheck, title: "Secure checkout", sub: "Card, PayNow and wallets" },
];

const helpLinks = [
  { href: "/account", label: "My account" },
  { href: "/account/orders", label: "Track my order" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/cart", label: "Cart" },
];

export async function SiteFooter() {
  const { goals, delivery } = await getCatalog();
  return (
    <footer className="relative mt-auto overflow-hidden bg-wine text-white/70">
      <BrandMark className="pointer-events-none absolute -right-24 top-16 w-[300px] text-white/[0.035] md:-right-16 md:top-4 md:w-[460px]" />

      {/* Brand statement */}
      <div className="relative mx-auto flex max-w-[1440px] flex-row items-end justify-between gap-4 px-4 pb-5 pt-8 md:px-6 md:pb-8 md:pt-12">
        <div className="flex min-w-0 flex-col gap-2 md:gap-2.5">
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
          {promises(delivery).map(({ icon: Icon, title, sub }) => (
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
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-2 gap-x-6 gap-y-6 px-4 py-6 md:grid-cols-[1.3fr_0.8fr_0.8fr_1.2fr_1.2fr] md:px-6 md:py-10">
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          <Image src="/images/brand/logo-light.png" alt="BioMe wellness" width={1140} height={565} className="h-10 w-auto self-start md:h-14" />
          <p className="hidden max-w-[340px] text-sm leading-relaxed md:block">
            Zero sugar, vegan gummies for every day, and for every body. Marine Collagen Powder contains fish.
          </p>
          <SocialLinks />
        </div>

        <FooterColumn title="SHOP">
          <FooterLink href="/shop">Shop all</FooterLink>
          {goals.map((g) => (
            <FooterLink key={g.id} href={`/shop/${g.id}`}>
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
          <p className="mb-3 font-display text-[11px] font-semibold tracking-[0.2em] text-highlight md:text-xs">CONTACT US</p>
          <ul className="flex flex-col gap-2.5 text-sm">
            {store.whatsapp && (
              <li>
                <a href={`https://wa.me/${store.whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2.5 transition-colors hover:text-white">
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-highlight" />
                  {support.whatsappDisplay}
                </a>
              </li>
            )}
            <li>
              <a href={`mailto:${support.email}`} className="inline-flex items-center gap-2.5 break-all transition-colors hover:text-white">
                <Mail className="h-4 w-4 shrink-0 text-highlight" aria-hidden />
                {support.email}
              </a>
            </li>
            <li className="inline-flex items-center gap-2.5 text-white/55">
              <Clock className="h-4 w-4 shrink-0 text-highlight" aria-hidden />
              {support.hours}
            </li>
          </ul>
        </div>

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
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 pb-24 pt-4 md:flex-row md:items-center md:justify-between md:px-6 md:pt-5 md:pb-28">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-white/70">
              © 2026 BioMe Wellness · {company.name} · UEN {company.uen}
            </p>
            <p className="text-[11px] text-white/50">{company.address}</p>
            <p className="max-w-[640px] text-[11px] leading-relaxed text-white/40">
              These products are food supplements and are not intended to diagnose, treat, cure or prevent any disease.
            </p>
            <nav aria-label="Policies" className="mt-3 flex flex-wrap gap-2">
              <Link href="/privacy" className="rounded-pill border border-white/15 px-3 py-1 text-xs text-white/75 hover:border-white/40 hover:text-white">
                Privacy
              </Link>
              <Link href="/terms" className="rounded-pill border border-white/15 px-3 py-1 text-xs text-white/75 hover:border-white/40 hover:text-white">
                Terms
              </Link>
              <Link href="/shipping" className="rounded-pill border border-white/15 px-3 py-1 text-xs text-white/75 hover:border-white/40 hover:text-white">
                Shipping
              </Link>
              <Link href="/refund" className="rounded-pill border border-white/15 px-3 py-1 text-xs text-white/75 hover:border-white/40 hover:text-white">
                Refunds
              </Link>
            </nav>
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

const socialLinks = [
  {
    href: social.facebook,
    label: "Facebook",
    icon: <path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.8-1.8H18V2.4a24 24 0 0 0-2.7-.2c-2.7 0-4.6 1.7-4.6 4.8v2.5H8V13h2.7v9H14Z" />,
  },
  {
    href: social.instagram,
    label: "Instagram",
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.5" cy="6.5" r="1" />
      </>
    ),
  },
  {
    href: social.tiktok,
    label: "TikTok",
    icon: <path d="M14 2h3c.3 2.4 1.8 4 4 4.3v3a8 8 0 0 1-4-1.4v7.6a5.5 5.5 0 1 1-5.5-5.5h.8v3h-.8a2.5 2.5 0 1 0 2.5 2.5V2Z" />,
  },
];

/** BioMe's Facebook, Instagram and TikTok pages. */
function SocialLinks() {
  return (
    <ul className="flex gap-2">
      {socialLinks.map((s) => (
        <li key={s.label}>
          <a
            href={s.href}
            target="_blank"
            rel="noreferrer"
            aria-label={`BioMe on ${s.label}`}
            title={s.label}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white/80 transition-colors hover:border-white/40 hover:text-white"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden="true">
              {s.icon}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M21 11.8a9 9 0 0 1-13.1 8l-4.8 1.3 1.3-4.6A9 9 0 1 1 21 11.8Z" />
      <path fill="currentColor" stroke="none" d="M8.4 7.1c-.6 0-1.4.7-1.4 1.9 0 3.1 4.7 7.7 7.7 7.7 1.2 0 2-.9 2-1.6 0-.4-2.2-1.6-2.6-1.6-.3 0-.8 1.1-1.2 1.1-.9 0-3.5-2.6-3.5-3.5 0-.4 1-.9 1-1.2 0-.4-1-2.8-2-2.8Z" />
    </svg>
  );
}
