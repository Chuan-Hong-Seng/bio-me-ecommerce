"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { signIn, signOut } from "@/lib/auth-client";

const field =
  "h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-ink/50 focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-ink)_6%,transparent)]";

/** Only allow redirects back into the admin portal. */
const safeNext = (next?: string) => (next && next.startsWith("/admin") && !next.startsWith("/admin/sign-in") ? next : "/admin");

export function AdminSignInForm({ next, notAdmin = false }: { next?: string; notAdmin?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState(notAdmin ? "That account doesn't have admin access." : "");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const { data, error } = await signIn.email({ email: String(f.get("email") ?? "").trim(), password: String(f.get("password") ?? "") });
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

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-soft">Email</span>
        <input name="email" type="email" required autoComplete="username" placeholder="you@biome.sg" className={field} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink-soft">Password</span>
        <span className="relative">
          <input name="password" type={showPw ? "text" : "password"} required autoComplete="current-password" placeholder="Your password" className={`${field} pr-11`} />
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
      <button type="submit" disabled={busy} className="press mt-2 h-11 rounded-lg bg-ink text-[13px] font-medium text-white transition-colors hover:bg-berry disabled:opacity-60">
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
