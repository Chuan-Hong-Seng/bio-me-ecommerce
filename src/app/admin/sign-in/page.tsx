import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AdminSignInForm } from "@/components/admin/admin-sign-in-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

async function Form({ searchParams }: { searchParams: PageProps<"/admin/sign-in">["searchParams"] }) {
  const { next, error } = await searchParams;
  return <AdminSignInForm next={typeof next === "string" ? next : undefined} notAdmin={error === "not-admin"} />;
}

export default function AdminSignInPage(props: PageProps<"/admin/sign-in">) {
  return (
    <main data-admin className="flex min-h-[100svh] flex-1 items-center justify-center bg-blush-soft px-4 py-12">
      <div className="flex w-full max-w-[380px] flex-col gap-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Image src="/images/brand/logo-dark.png" alt="BioMe wellness" width={1140} height={565} priority className="h-12 w-auto" />
          <span className="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-medium tracking-[0.14em] text-muted">ADMIN</span>
        </div>
        <div className="flex flex-col gap-6 rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-medium tracking-[-0.01em] text-ink">Sign in to the admin portal</h1>
            <p className="text-[13px] text-muted">For BioMe staff only.</p>
          </div>
          <Suspense fallback={<AdminSignInForm />}>
            <Form searchParams={props.searchParams} />
          </Suspense>
        </div>
        <Link href="/" className="text-center text-[13px] text-muted hover:text-ink">
          ← Back to the store
        </Link>
      </div>
    </main>
  );
}
