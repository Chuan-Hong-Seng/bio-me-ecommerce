import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/password-reset-forms";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token, error } = await searchParams;
  return (
    <main className="flex min-h-[calc(100svh-70px)] items-center bg-paper px-5 py-12 sm:px-10">
      <ResetPasswordForm token={typeof token === "string" ? token : undefined} invalid={error === "INVALID_TOKEN"} />
    </main>
  );
}
