"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Props = {
  email: string;
  onVerified: () => void;
  onBack: () => void;
};

export function EmailVerificationForm({ email, onVerified, onBack }: Props) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<"verify" | "resend" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("verify");
    setError("");
    setNotice("");
    try {
      const result = await authClient.emailOtp.verifyEmail({ email, otp: code });
      if (result.error) {
        setError(result.error.status === 429 ? "Too many attempts. Wait a minute and try again." : "This code is incorrect or has expired. Try again or request a new code.");
        return;
      }
      onVerified();
    } catch {
      setError("We couldn’t verify your email right now. Please try again.");
    } finally {
      setPending(null);
    }
  }

  async function resend() {
    setPending("resend");
    setError("");
    setNotice("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      if (result.error) {
        setError(result.error.status === 429 ? "Please wait a minute before requesting another code." : "We couldn’t send a new code. Please try again.");
      } else {
        setCode("");
        setNotice("A new code was requested. Check your email.");
      }
    } catch {
      setError("We couldn’t send a new code. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <form onSubmit={verify} className="flex flex-col gap-4">
      <div className="space-y-2">
        <h2 className="font-serif text-2xl font-medium text-ink">Verify your email</h2>
        <p className="break-words text-sm text-ink-soft">Enter the six-digit code sent to <strong>{email}</strong>. The code expires in 5 minutes.</p>
      </div>
      <label className="flex flex-col gap-2 text-sm font-medium text-ink">
        Verification code
        <input
          name="code"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={6}
          pattern="[0-9]{6}"
          placeholder="000000"
          required
          className="h-14 w-full rounded-xl border border-line bg-white px-4 text-center font-mono text-2xl font-semibold tracking-[0.24em] text-ink focus-visible:outline-2 focus-visible:outline-berry"
        />
      </label>
      {error && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="text-sm text-berry">{notice}</p>}
      <button type="submit" disabled={!!pending || code.length !== 6} className="press min-h-12 rounded-pill bg-berry px-4 font-semibold text-white disabled:opacity-60">
        {pending === "verify" ? "Verifying…" : "Verify email"}
      </button>
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <button type="button" disabled={!!pending} onClick={onBack} className="text-muted hover:underline">Back</button>
        <button type="button" disabled={!!pending} onClick={resend} className="font-medium text-berry hover:underline disabled:opacity-60">
          {pending === "resend" ? "Sending…" : "Resend code"}
        </button>
      </div>
    </form>
  );
}
