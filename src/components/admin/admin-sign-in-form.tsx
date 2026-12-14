"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { EmailVerificationForm } from "../email-verification-form";
import { signIn, signOut } from "@/lib/auth-client";

const field =
  "peer h-11 w-full rounded-lg border border-line bg-white pr-3.5 pl-10 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-berry focus:ring-4 focus:ring-berry/10";
const fieldIcon = "pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint transition-colors peer-focus:text-berry";

/** Only allow redirects back into the admin portal. */
const safeNext = (next?: string) => (next && next.startsWith("/admin") && !next.startsWith("/admin/sign-in") ? next : "/admin");

export function AdminSignInForm({ next, notAdmin = false }: { next?: string; notAdmin?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState(notAdmin ? "That account doesn't have admin access." : "");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const email = String(f.get("email") ?? "").trim();
    const { data, error } = await signIn.email({ email, password: String(f.get("password") ?? "") });
    if (error?.code === "EMAIL_NOT_VERIFIED") {
      setBusy(false);
      setVerifyEmail(email);
      return;
    }
    if (error) {
      setBusy(false);
      setError(error.status === 401 ? "Wrong email or password." : (error.message ?? "Something went wrong. Please try again."));
      return;
    }
    if ((data?.user as { role?: string } | undefined)?.role !== "admin") {
      await signOut();
      setBusy(false);
      setError("That account doesn't have admin access.");
      return;
    }
    router.push(safeNext(next));
    router.refresh();
  }

  if (verifyEmail) return (
    <EmailVerificationForm
      email={verifyEmail}
      onVerified={() => { setVerifiedEmail(verifyEmail); setVerifyEmail(""); }}
      onBack={() => setVerifyEmail("")}
    />
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {verifiedEmail && <p role="status" className="rounded-xl bg-success-soft p-3 text-sm text-success">Email verified. Sign in to continue.</p>}
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-soft">Email</span>
        <span className="relative">
          <input name="email" type="email" defaultValue={verifiedEmail} required autoComplete="username" placeholder="you@biome.sg" className={field} />
          <Mail className={fieldIcon} strokeWidth={1.8} aria-hidden />
        </span>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-soft">Password</span>
        <span className="relative">
          <input name="password" type={showPw ? "text" : "password"} required autoComplete="current-password" placeholder="Your password" className={`${field} pr-11`} />
          <Lock className={fieldIcon} strokeWidth={1.8} aria-hidden />
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            aria-label={showPw ? "Hide password" : "Show password"}
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink"
          >
            {showPw ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
        </span>
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="press group mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-berry-deep text-[13px] font-medium text-white shadow-[0_1px_2px_rgb(0_0_0/0.1)] transition-colors hover:bg-ink disabled:opacity-70"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Signing in…
          </>
        ) : (
          <>
            Sign in
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
