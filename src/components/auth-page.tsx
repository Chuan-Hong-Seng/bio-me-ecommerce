import Image from "next/image";
import { Suspense } from "react";
import { AuthForm } from "./auth-form";
import { BrandMark } from "./brand-mark";

async function FormForRequest({ mode, searchParams }: { mode: "sign-in" | "sign-up"; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { next } = await searchParams;
  return <AuthForm mode={mode} next={typeof next === "string" ? next : undefined} />;
}

/** Split layout: brand image on the left (desktop), form on the right. */
export function AuthPage({ mode, searchParams }: { mode: "sign-in" | "sign-up"; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main className="mx-auto grid w-full max-w-[1440px] flex-1 gap-10 px-4 py-10 md:px-6 md:py-16 lg:grid-cols-2 lg:gap-16">
      <div className="relative hidden overflow-hidden rounded-[20px] bg-wine lg:block">
        <Image src="/images/banners/range.jpg" alt="" fill sizes="50vw" className="object-cover opacity-90" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-[linear-gradient(transparent,color-mix(in_oklab,var(--color-wine-deep)_85%,transparent))] p-10 pt-24 text-white">
          <BrandMark className="w-10 text-highlight" />
          <p className="font-serif text-[36px] font-medium leading-tight tracking-[-0.02em]">Better Bio. Better Me.</p>
          <p className="text-white/75">Your orders, your favourites and your details, all in one place.</p>
        </div>
      </div>
      <div className="flex items-center py-4">
        <Suspense fallback={<AuthForm mode={mode} />}>
          <FormForRequest mode={mode} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
