"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { authClient } from "@/lib/auth-client";

const field =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-ink/50 focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-ink)_6%,transparent)]";

const button = "press mt-2 h-12 rounded-pill bg-ink text-[13px] font-medium tracking-[0.1em] text-white transition-colors hover:bg-berry disabled:opacity-60";

export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    setError("");
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      setError(error.status === 429 ? "Too many attempts. Wait a minute and try again." : (error.message ?? "Something went wrong. Please try again."));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="mx-auto flex w-full max-w-[400px] flex-col gap-5">
        <h1 className="text-[26px] font-medium leading-tight tracking-[-0.02em] text-ink md:text-[30px]">Check your email</h1>
        <p role="status" className="rounded-xl bg-success-soft p-3 text-sm text-success">
          If an account uses that email, we&apos;ve sent a link to reset the password. The link expires in 1 hour.
        </p>
        <Link href="/sign-in" className="text-center text-[13px] font-medium text-ink underline underline-offset-4 hover:text-berry">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="text-[26px] font-medium leading-tight tracking-[-0.02em] text-ink md:text-[30px]">Forgot password</h1>
        <p className="text-sm text-ink-soft">Enter the email on your account and we&apos;ll send a link to choose a new password.</p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-ink">Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={button}>
          {busy ? "Please wait…" : "SEND RESET LINK"}
        </button>
      </form>
      <p className="text-center text-[13px] text-ink-soft">
        Remembered it?{" "}
        <Link href="/sign-in" className="font-medium text-ink underline underline-offset-4 hover:text-berry">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm({ token, invalid }: { token?: string; invalid?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(invalid || !token ? "This reset link is invalid or has expired. Request a new one." : "");
  const [showPw, setShowPw] = useState(false);
  const usable = Boolean(token) && !invalid;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return;
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    const confirm = String(f.get("confirm") ?? "");
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError("");
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    setBusy(false);
    if (error) {
      setError(error.code === "INVALID_TOKEN" ? "This reset link is invalid or has expired. Request a new one." : (error.message ?? "Something went wrong. Please try again."));
      return;
    }
    router.push("/sign-in?reset=1");
    router.refresh();
  }

  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="text-[26px] font-medium leading-tight tracking-[-0.02em] text-ink md:text-[30px]">Choose a new password</h1>
        <p className="text-sm text-ink-soft">Use at least 8 characters.</p>
      </div>
      {usable ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink">New password</span>
            <span className="relative">
              <input
                name="password"
                type={showPw ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="New password"
                className={`${field} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink"
              >
                {showPw ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink">Confirm password</span>
            <input name="confirm" type={showPw ? "text" : "password"} required minLength={8} autoComplete="new-password" placeholder="Repeat the password" className={field} />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className={button}>
            {busy ? "Please wait…" : "SAVE PASSWORD"}
          </button>
        </form>
      ) : (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <p className="text-center text-[13px] text-ink-soft">
        <Link href={usable ? "/sign-in" : "/forgot-password"} className="font-medium text-ink underline underline-offset-4 hover:text-berry">
          {usable ? "Back to sign in" : "Request a new link"}
        </Link>
      </p>
    </div>
  );
}
