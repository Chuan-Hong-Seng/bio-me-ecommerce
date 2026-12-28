import Image from "next/image";
import { Suspense } from "react";
import { AuthForm } from "./auth-form";
import { BrandMark } from "./brand-mark";
import { googleEnabled } from "@/lib/auth";
import { brand } from "@/lib/store-config";

type Mode = "sign-in" | "sign-up";
type SP = Promise<Record<string, string | string[] | undefined>>;

const panel: Record<Mode, { image: string; position: string; title: string; text: string }> = {
  "sign-in": {
    image: "/images/lifestyle/hair-model.jpg",
    position: "object-[60%_center]",
    title: "Good to see you again.",
    text: "Pick up where you left off. Your orders and saved favourites are waiting.",
  },
  "sign-up": {
    image: "/images/products/marine-collagen-model.jpg",
    position: "object-center",
    title: "Small daily habits, real results.",
    text: "Join BioMe to save favourites, follow your orders and check out faster.",
  },
};


async function FormForRequest({ mode, searchParams }: { mode: Mode; searchParams: SP }) {
  const { next, error, verified, reset } = await searchParams;
  return <AuthForm mode={mode} google={googleEnabled} next={typeof next === "string" ? next : undefined} oauthError={error === "google"} verified={verified === "1"} reset={reset === "1"} />;
}

/** Split layout that fills the screen under the sticky header (100svh minus the header): brand image on the left (desktop), form on the right. */
export function AuthPage({ mode, searchParams }: { mode: Mode; searchParams: SP }) {
  const p = panel[mode];
  return (
    <main className="grid min-h-[calc(100svh-70px)] w-full grid-cols-1 bg-paper lg:h-[calc(100svh-85px)] lg:min-h-[600px] lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-wine lg:block">
        <Image src={p.image} alt="" fill priority sizes="55vw" className={`object-cover ${p.position}`} />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--color-wine-deep)_35%,transparent)_0%,transparent_28%,transparent_45%,color-mix(in_oklab,var(--color-wine-deep)_88%,transparent)_100%)]" />

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-10 pb-32 text-white xl:px-14">
          <BrandMark className="w-8 text-white/80" />
          <p className="max-w-[460px] text-[30px] font-medium leading-[1.15] tracking-[-0.02em] xl:text-[36px]">{p.title}</p>
          <p className="max-w-[420px] text-sm leading-relaxed text-white/75">{p.text}</p>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/20 pt-5 text-xs tracking-[0.12em] text-white/80">
            {brand.facts.slice(0, 3).map((t) => (
              <li key={t}>{t.toUpperCase()}</li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="flex min-w-0 flex-col px-5 py-6 sm:px-10 lg:min-h-0 lg:overflow-y-auto lg:px-14">
        <div className="flex flex-1 items-center py-10">
          <Suspense fallback={<AuthForm mode={mode} google={googleEnabled} />}>
            <FormForRequest mode={mode} searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
