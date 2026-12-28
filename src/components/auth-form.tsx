"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signIn, signUp } from "@/lib/auth-client";
import { EmailVerificationForm } from "./email-verification-form";
import { GoogleLogo } from "./google-logo";

/** Only allow redirects back into this site. */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/account");

const field =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-ink/50 focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-ink)_6%,transparent)]";

export function AuthForm({
  mode,
  next,
  google = false,
  oauthError = false,
  verified = false,
  reset = false,
}: {
  mode: "sign-in" | "sign-up";
  next?: string;
  /** Show "Continue with Google" (only when Google keys are configured). */
  google?: boolean;
  /** Came back from Google with an error. */
  oauthError?: boolean;
  verified?: boolean;
  /** Password was just reset. */
  reset?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState(oauthError ? "Google sign-in didn't finish. Please try again." : "");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const isUp = mode === "sign-up";
  const target = safeNext(next);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setBusy(true);
    setError("");
    const { error } = isUp
      ? await signUp.email({ email, password, name: String(f.get("name") ?? "").trim() })
      : await signIn.email({ email, password });
    setBusy(false);
    if (error?.code === "EMAIL_NOT_VERIFIED" || (isUp && !error)) {
      setVerifyEmail(email);
      return;
    }
    if (error) {
      setError(
        error.status === 401 || error.code === "INVALID_EMAIL_OR_PASSWORD"
          ? "That email and password don't match. Please try again."
          : error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
            ? "An account with this email already exists. Sign in instead."
            : (error.message ?? "Something went wrong. Please try again."),
      );
      return;
    }
    router.push(target);
    router.refresh();
  }

  async function withGoogle() {
    setBusy(true);
    setError("");
    const { error } = await signIn.social({
      provider: "google",
      callbackURL: target,
      errorCallbackURL: `/${mode}?error=google${next ? `&next=${encodeURIComponent(next)}` : ""}`,
    });
    // On success the browser is already on its way to Google.
    if (error) {
      setBusy(false);
      setError(error.message ?? "Google sign-in isn't available right now.");
    }
  }

  if (verifyEmail) return (
    <div className="mx-auto w-full max-w-[400px]">
      <EmailVerificationForm
        email={verifyEmail}
        onVerified={() => {
          if (isUp) {
            router.replace(`/sign-in?verified=1&next=${encodeURIComponent(target)}`);
          } else {
            setVerifiedEmail(verifyEmail);
          }
          setVerifyEmail("");
        }}
        onBack={() => setVerifyEmail("")}
      />
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-7">
      <nav aria-label="Account" className="grid grid-cols-2 rounded-pill border border-line bg-white p-1 text-[13px]">
        {(["sign-in", "sign-up"] as const).map((m) => (
          <Link
            key={m}
            href={`/${m}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            aria-current={m === mode ? "page" : undefined}
            className={`flex h-9 items-center justify-center rounded-pill transition-colors ${m === mode ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"}`}
          >
            {m === "sign-in" ? "Sign in" : "Create account"}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-2">
        <h1 className="text-[26px] font-medium leading-tight tracking-[-0.02em] text-ink md:text-[30px]">{isUp ? "Create your account" : "Welcome back"}</h1>
        <p className="text-sm text-ink-soft">
          {isUp ? "Save your favourites, track your orders and check out faster." : "Sign in to see your orders and wishlist."}
        </p>
      </div>

      {google && (
        <div className="flex flex-col gap-5">
          <button
            type="button"
            onClick={withGoogle}
            disabled={busy}
            className="press flex h-12 items-center justify-center gap-3 rounded-pill border border-line bg-white text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:opacity-60"
          >
            <GoogleLogo className="h-[18px] w-[18px]" />
            Continue with Google
          </button>
          <p className="flex items-center gap-4 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            or with email
          </p>
        </div>
      )}

      {(verified || verifiedEmail) && <p role="status" className="rounded-xl bg-success-soft p-3 text-sm text-success">Email verified. Sign in to continue.</p>}
      {reset && <p role="status" className="rounded-xl bg-success-soft p-3 text-sm text-success">Password updated. Sign in with your new password.</p>}
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
        {isUp && (
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink">Full name</span>
            <input name="name" required autoComplete="name" placeholder="e.g. Alex Tan" className={field} />
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-ink">Email</span>
          <input name="email" type="email" defaultValue={verifiedEmail} required autoComplete="email" placeholder="you@example.com" className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-[13px] font-medium text-ink">
            Password
            {isUp ? (
              <span className="text-xs font-normal text-muted">At least 8 characters</span>
            ) : (
              <Link href="/forgot-password" className="text-xs font-normal text-muted underline-offset-4 hover:text-ink hover:underline">
                Forgot password?
              </Link>
            )}
          </span>
          <span className="relative">
            <input
              name="password"
              type={showPw ? "text" : "password"}
              required
              minLength={8}
              autoComplete={isUp ? "new-password" : "current-password"}
              placeholder={isUp ? "Create a password" : "Your password"}
              className={`${field} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink"
            >
              {showPw ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            </button>
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="press mt-2 h-12 rounded-pill bg-ink text-[13px] font-medium tracking-[0.1em] text-white transition-colors hover:bg-berry disabled:opacity-60"
        >
          {busy ? "Please wait…" : isUp ? "CREATE ACCOUNT" : "SIGN IN"}
        </button>
      </form>

      <p className="text-center text-[13px] text-ink-soft">
        {isUp ? "Already have an account? " : "New to BioMe? "}
        <Link
          href={`${isUp ? "/sign-in" : "/sign-up"}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-medium text-ink underline underline-offset-4 hover:text-berry"
        >
          {isUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
