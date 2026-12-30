import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Leaf, Scale, ShieldCheck, Wallet } from "lucide-react";
import { PolicyHelp, PolicyNav } from "@/components/policy-page";
import { company } from "@/lib/store-config";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for ordering from BioMe Wellness.",
  alternates: { canonical: "/terms" },
};

const related = [
  { href: "/privacy", title: "Privacy Policy", text: "How we collect and use your details." },
  { href: "/shipping", title: "Shipping", text: "Singapore S$4.00 · 3–5 working days." },
  { href: "/refund", title: "Refund and Returns", text: "Damaged, wrong, or change of mind." },
] as const;

const jumps = [
  { href: "#agreement", label: "Agreement" },
  { href: "#products", label: "Products" },
  { href: "#prices", label: "Prices" },
  { href: "#orders", label: "Orders" },
] as const;

export default function TermsPage() {
  return (
    <main className="bg-paper">
      <div className="border-b border-line bg-blush-soft">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5 px-4 pt-10 pb-8 sm:px-6 md:pt-14 md:pb-10">
          <div className="flex max-w-[680px] flex-col gap-3">
            <p className="text-sm text-muted">BioMe Wellness</p>
            <h1 className="font-serif text-[32px] font-medium tracking-[-0.02em] text-ink md:text-[44px]">Terms</h1>
            <p className="text-[15px] leading-relaxed text-ink-soft">
              These terms apply when you place an order on biomewellness.co. The website is operated by {company.name} (UEN {company.uen}), {company.address}.
            </p>
            <p className="text-sm text-muted">Last updated 30 December 2026</p>
          </div>
          <div className="lg:hidden">
            <PolicyNav current="/terms" compact />
          </div>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-4 py-8 sm:px-6 md:py-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden lg:sticky lg:top-32 lg:block lg:self-start">
          <p className="mb-3 px-3.5 text-sm text-muted">Policies</p>
          <PolicyNav current="/terms" />
          <nav aria-label="On this page" className="mt-6 flex flex-col gap-1 border-t border-line pt-4">
            <p className="mb-1 px-3.5 text-sm text-muted">On this page</p>
            {jumps.map((j) => (
              <a key={j.href} href={j.href} className="rounded-2xl px-3.5 py-2 text-sm text-muted hover:bg-white/70 hover:text-ink">
                {j.label}
              </a>
            ))}
          </nav>
        </aside>

        <div className="flex flex-col gap-5">
          <section className="rounded-[28px] border border-line bg-white px-5 py-6 shadow-card sm:px-8 sm:py-8">
            <p className="text-sm text-muted">Related pages</p>
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {related.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="press flex h-full flex-col gap-2 rounded-2xl border border-line bg-blush-soft px-4 py-4 hover:border-berry/30">
                    <span className="flex items-center justify-between gap-3 font-medium text-ink">
                      {item.title}
                      <ArrowRight className="h-4 w-4 shrink-0 text-berry" aria-hidden />
                    </span>
                    <span className="text-sm leading-relaxed text-ink-soft">{item.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <article className="flex flex-col gap-8 rounded-[28px] border border-line bg-white px-5 py-6 shadow-card sm:px-8 sm:py-8">
            <section id="agreement" className="scroll-mt-32">
              <h2 className="text-[20px] font-medium tracking-[-0.01em] text-ink">Agreement</h2>
              <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">
                By placing an order on biomewellness.co, you agree to these terms and to our Privacy Policy, Shipping, and Refund and Returns pages.
              </p>
            </section>

            <section id="products" className="scroll-mt-32 border-t border-line-soft pt-8">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint text-berry">
                  <Leaf className="h-4 w-4" aria-hidden />
                </span>
                <div>
                  <h2 className="text-[20px] font-medium tracking-[-0.01em] text-ink">Products</h2>
                  <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">
                    BioMe products are food supplements. They are not intended to diagnose, treat, cure, or prevent any disease.
                  </p>
                </div>
              </div>
              <p className="mt-4 rounded-2xl bg-mint/60 px-4 py-3.5 text-[15px] leading-relaxed text-ink-soft">
                Please read the label and consult a doctor if you are pregnant, nursing, taking medication, or have a medical condition.
              </p>
            </section>

            <section id="prices" className="scroll-mt-32 border-t border-line-soft pt-8">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun text-berry">
                  <Wallet className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[20px] font-medium tracking-[-0.01em] text-ink">Prices and orders</h2>
                  <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-blush-soft px-4 py-3.5">
                      <dt className="text-xs text-muted">Prices</dt>
                      <dd className="mt-1 text-[15px] font-medium text-ink">Singapore dollars, shown at checkout</dd>
                    </div>
                    <div className="rounded-2xl bg-blush-soft px-4 py-3.5">
                      <dt className="text-xs text-muted">GST</dt>
                      <dd className="mt-1 text-[15px] font-medium text-ink">No GST charged</dd>
                    </div>
                  </dl>
                  <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">
                    We may refuse or cancel an order if a product is unavailable, if there is a pricing error, or if we suspect fraud. If we cancel a paid order, we will refund the
                    amount paid.
                  </p>
                </div>
              </div>
            </section>

            <section id="orders" className="scroll-mt-32 grid gap-4 border-t border-line-soft pt-8 md:grid-cols-2">
              <div className="rounded-2xl border border-line px-4 py-4">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-blush text-berry">
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                </span>
                <h2 className="mt-3 text-[18px] font-medium text-ink">Who can order</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">You must be 18 or older, or have a parent or guardian place the order.</p>
              </div>
              <div className="rounded-2xl border border-line px-4 py-4">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-blush text-berry">
                  <Scale className="h-4 w-4" aria-hidden />
                </span>
                <h2 className="mt-3 text-[18px] font-medium text-ink">Governing law</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">These terms are governed by the laws of Singapore.</p>
              </div>
            </section>

            <PolicyHelp />
          </article>
        </div>
      </div>
    </main>
  );
}
