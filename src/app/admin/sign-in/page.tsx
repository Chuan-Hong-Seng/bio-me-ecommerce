import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, BarChart3, Package, ShieldCheck, Tag } from "lucide-react";
import { AdminSignInForm } from "@/components/admin/admin-sign-in-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

async function Form({ searchParams }: { searchParams: PageProps<"/admin/sign-in">["searchParams"] }) {
  const { next, error } = await searchParams;
  return <AdminSignInForm next={typeof next === "string" ? next : undefined} notAdmin={error === "not-admin"} />;
}

const features = [
  { icon: BarChart3, title: "Sales at a glance", text: "Revenue, orders and best sellers" },
  { icon: Package, title: "Products and categories", text: "Prices, stock, photos and details" },
  { icon: Tag, title: "Promotions", text: "See which promo codes are used" },
];

/** Three product photos fanned out like cards on the brand panel. */
function PhotoStack() {
  const cards = [
    { src: "/images/scenes/magnesium.jpg", cls: "-rotate-[8deg] -translate-x-[58%] translate-y-6" },
    { src: "/images/scenes/vitamin-c.jpg", cls: "rotate-[8deg] translate-x-[58%] translate-y-6" },
    { src: "/images/scenes/marine-collagen.jpg", cls: "z-10 -translate-y-2" },
  ];
  return (
    <div aria-hidden className="relative mx-auto h-[240px] w-[200px] xl:h-[280px] xl:w-[230px]">
      {cards.map((c) => (
        <div
          key={c.src}
          className={`absolute inset-0 overflow-hidden rounded-2xl border-4 border-white/90 bg-white shadow-[0_24px_48px_rgb(0_0_0/0.35)] ${c.cls}`}
        >
          <Image src={c.src} alt="" fill sizes="230px" className="object-cover" />
        </div>
      ))}
    </div>
  );
}

export default function AdminSignInPage(props: PageProps<"/admin/sign-in">) {
  return (
    <main data-admin className="flex min-h-[100svh] flex-1 bg-[#f4f4ef]">
      {/* Brand panel, large screens only */}
      <section className="relative hidden w-[46%] max-w-[640px] flex-col justify-between overflow-hidden bg-berry-deep px-12 py-10 text-white lg:flex xl:px-16">
        <div aria-hidden className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-[#9fd4b4]/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-white/8 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <Image src="/images/brand/logo-white.png" alt="BioMe wellness" width={1140} height={565} priority className="h-10 w-auto" />
          <span className="rounded border border-white/25 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.14em] text-white/70">ADMIN</span>
        </div>

        <div className="relative flex flex-col gap-12">
          <PhotoStack />
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h2 className="text-[28px] leading-tight font-medium tracking-[-0.02em] xl:text-[32px]">Everything you need to run the BioMe store.</h2>
              <p className="text-sm text-white/60">Better Bio. Better Me.</p>
            </div>
            <ul className="flex flex-col gap-4">
              {features.map((f) => (
                <li key={f.title} className="flex items-center gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#9fd4b4]">
                    <f.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium">{f.title}</span>
                    <span className="block text-xs text-white/55">{f.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="relative text-xs text-white/40">© BioMe wellness · Singapore</p>
      </section>

      {/* Sign-in form */}
      <section className="flex flex-1 flex-col px-5 py-8 sm:px-8">
        <div className="flex justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] text-muted transition-colors hover:bg-white hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back to the store
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="flex w-full max-w-[400px] flex-col gap-8">
            <Image src="/images/brand/logo-dark.png" alt="BioMe wellness" width={1140} height={565} priority className="h-11 w-auto self-start lg:hidden" />

            <div className="flex flex-col gap-2">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-medium text-success">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                Staff only
              </span>
              <h1 className="text-[26px] font-medium tracking-[-0.02em] text-ink">Welcome back</h1>
              <p className="text-sm text-muted">Sign in with your BioMe admin account.</p>
            </div>

            <div className="rounded-2xl border border-line/70 bg-white p-6 shadow-[0_1px_2px_rgb(28_28_26/0.04),0_12px_32px_rgb(28_28_26/0.06)] sm:p-7">
              <Suspense fallback={<AdminSignInForm />}>
                <Form searchParams={props.searchParams} />
              </Suspense>
            </div>

          </div>
        </div>
      </section>
    </main>
  );
}
