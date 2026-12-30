import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { store, support } from "@/lib/store-config";

const policies = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/shipping", label: "Shipping" },
  { href: "/refund", label: "Refunds" },
] as const;

type PolicyHref = (typeof policies)[number]["href"];

export function PolicyNav({ current, compact = false }: { current: PolicyHref; compact?: boolean }) {
  return (
    <nav aria-label="Policies" className={compact ? "flex gap-2 overflow-x-auto pb-1 no-scrollbar" : "flex flex-col gap-1"}>
      {policies.map((p) => {
        const active = p.href === current;
        return (
          <Link
            key={p.href}
            href={p.href}
            aria-current={active ? "page" : undefined}
            className={
              compact
                ? `press inline-flex h-10 shrink-0 items-center rounded-pill px-4 text-sm font-medium ${active ? "bg-berry text-white" : "border border-line bg-white text-ink-soft hover:border-berry/40 hover:text-ink"}`
                : `rounded-2xl px-3.5 py-2.5 text-[15px] ${active ? "bg-white font-medium text-ink shadow-card" : "text-muted hover:bg-white/70 hover:text-ink"}`
            }
          >
            {p.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** One titled block inside a policy page. */
export function PolicySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 border-t border-line-soft pt-6">
      <h2 className="text-[18px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
      <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-ink-soft [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2">{children}</div>
    </section>
  );
}

/** Contact strip used at the bottom of policy pages. */
export function PolicyHelp() {
  return (
    <div className="mt-1 flex flex-col gap-3 rounded-2xl bg-blush-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium text-ink">Need help?</p>
        <p className="mt-1 text-sm text-ink-soft">We reply during support hours.</p>
      </div>
      <div className="flex flex-col gap-1.5 text-sm text-ink">
        <a href={`mailto:${support.email}`} className="inline-flex items-center gap-2 hover:underline">
          <Mail className="h-4 w-4 text-berry" aria-hidden />
          {support.email}
        </a>
        <a href={`https://wa.me/${store.whatsapp}`} className="inline-flex items-center gap-2 hover:underline">
          <MessageCircle className="h-4 w-4 text-berry" aria-hidden />
          WhatsApp {support.whatsappDisplay} · {support.hours}
        </a>
      </div>
    </div>
  );
}

/** Shared layout for the published policy pages. */
export function PolicyPage({
  current,
  title,
  intro,
  facts,
  children,
}: {
  current: PolicyHref;
  title: string;
  intro: React.ReactNode;
  facts?: { label: string; value: string }[];
  children: React.ReactNode;
}) {
  return (
    <main className="bg-paper">
      <div className="border-b border-line bg-blush-soft">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-5 px-4 pt-10 pb-8 sm:px-6 md:pt-14 md:pb-10">
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted">BioMe Wellness</p>
            <h1 className="font-serif text-[32px] font-medium tracking-[-0.02em] text-ink md:text-[44px]">{title}</h1>
            <p className="max-w-[640px] text-[15px] leading-relaxed text-ink-soft">{intro}</p>
            <p className="text-sm text-muted">Last updated 30 December 2026</p>
          </div>
          <div className="lg:hidden">
            <PolicyNav current={current} compact />
          </div>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-4 py-8 sm:px-6 md:py-12 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden lg:sticky lg:top-32 lg:block lg:self-start">
          <p className="mb-3 px-3.5 text-sm text-muted">Policies</p>
          <PolicyNav current={current} />
        </aside>

        <article className="flex flex-col gap-6 rounded-[28px] border border-line bg-white px-5 py-6 shadow-card sm:px-8 sm:py-8">
          {facts && facts.length > 0 && (
            <dl className="grid gap-3 sm:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="rounded-2xl bg-blush-soft px-4 py-3.5">
                  <dt className="text-xs text-muted">{f.label}</dt>
                  <dd className="mt-1 text-[15px] font-medium text-ink">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {children}
          <PolicyHelp />
        </article>
      </div>
    </main>
  );
}
