"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signIn, signUp } from "@/lib/auth-client";

/** Only allow redirects back into this site. */
const safeNext = (next: string | undefined) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/account");

const field =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40";

export function AuthForm({ mode, next }: { mode: "sign-in" | "sign-up"; next?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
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

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[32px] font-medium tracking-[-0.02em] text-ink md:text-[40px]">{isUp ? "Create your account" : "Welcome back"}</h1>
        <p className="text-ink-soft">
          {isUp ? "Save your favourites, track your orders and check out faster." : "Sign in to see your orders and wishlist."}
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
        {isUp && (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-ink">Full name</span>
            <input name="name" required autoComplete="name" placeholder="e.g. Alex Tan" className={field} />
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-sm text-ink">Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-sm text-ink">
            Password
            {isUp && <span className="text-xs text-muted">At least 8 characters</span>}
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
          className="press mt-2 h-12 rounded-pill bg-berry text-sm font-medium tracking-[0.06em] text-white hover:bg-berry-deep disabled:opacity-60"
        >
          {busy ? "Please wait…" : isUp ? "CREATE ACCOUNT" : "SIGN IN"}
        </button>
      </form>

      <p className="border-t border-line pt-6 text-sm text-ink-soft">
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
