import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/password-reset-forms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-[calc(100svh-70px)] items-center bg-paper px-5 py-12 sm:px-10">
      <ForgotPasswordForm />
    </main>
  );
}
