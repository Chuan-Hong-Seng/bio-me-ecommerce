"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signIn, signUp } from "@/lib/auth-client";

/** Only allow redirects back into this site. */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");

const field =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-ink/50 focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-ink)_6%,transparent)]";

/** Google's four-colour "G", as Google asks sign-in buttons to show it. */
function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-[18px] w-[18px]" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function AuthForm({
  mode,
  next,
  google = false,
  oauthError = false,
}: {
  mode: "sign-in" | "sign-up";
  next?: string;
  /** Show "Continue with Google" (only when Google keys are configured). */
  google?: boolean;
  /** Came back from Google with an error. */
  oauthError?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState(oauthError ? "Google sign-in didn't finish. Please try again." : "");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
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
            <GoogleIcon />
            Continue with Google
          </button>
          <p className="flex items-center gap-4 text-xs text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            or with email
          </p>
        </div>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
        {isUp && (
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink">Full name</span>
            <input name="name" required autoComplete="name" placeholder="e.g. Alex Tan" className={field} />
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-ink">Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-[13px] font-medium text-ink">
            Password
            {isUp && <span className="text-xs font-normal text-muted">At least 8 characters</span>}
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
