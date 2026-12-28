import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { emailSocialLinks, escapeEmailHtml } from "./email-social";
import { siteOrigin } from "./site-url";
import { support } from "./store-config";

const verificationSubject = "Verify your BioMe email";
export const verificationExpiresIn = 300;
export const localVerificationCode = process.env.NODE_ENV === "development"
  && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(siteOrigin()).hostname);

const firstName = (name?: string) => name?.trim().split(/\s+/)[0] || "there";

async function renderEmail(file: string, values: Record<string, string>) {
  const origin = values.site_url;
  const template = await readFile(join(process.cwd(), "emails", file), "utf8");
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => key === "social_links_html" ? emailSocialLinks(origin) : escapeEmailHtml(values[key] ?? ""));
}

async function deliverEmail({ email, subject, html, text, failure }: { email: string; subject: string; html: string; text: string; failure: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    if (!localVerificationCode || apiKey || from) throw new Error("Set RESEND_API_KEY and EMAIL_FROM to deliver emails.");
    const outbox = join(process.cwd(), ".next", "email-outbox");
    await mkdir(outbox, { recursive: true, mode: 0o700 });
    const filename = join(outbox, `${randomUUID()}.eml`);
    await writeFile(filename, [
      "From: BioMe Wellness <dev@localhost>",
      `To: ${email}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      "Content-Type: text/html; charset=UTF-8",
      "",
      html,
    ].join("\r\n"), { mode: 0o600, flag: "wx" });
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [email], subject, html, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${failure} (mail provider status ${response.status}).`);
}

export async function sendVerificationEmail({ email, code, firstName: name }: { email: string; code: string; firstName?: string }) {
  const origin = siteOrigin();
  const html = await renderEmail("verify-email.html", {
    site_url: origin,
    first_name: firstName(name),
    verification_code: code,
    support_url: process.env.EMAIL_SUPPORT_URL || `mailto:${support.email}`,
  });
  const text = `Your BioMe verification code is ${code}. Enter it on the website within ${verificationExpiresIn / 60} minutes. If you didn’t create an account, you can ignore this email.`;
  await deliverEmail({ email, subject: verificationSubject, html, text, failure: "Verification email could not be delivered" });
}

/** Sends the customer password-reset email. `resetUrl` is the one-time link from Better Auth. */
export async function sendPasswordResetEmail({ email, resetUrl, firstName: name }: { email: string; resetUrl: string; firstName?: string }) {
  const origin = siteOrigin();
  const html = await renderEmail("reset-password.html", {
    site_url: origin,
    first_name: firstName(name),
    reset_url: resetUrl,
    support_url: process.env.EMAIL_SUPPORT_URL || `mailto:${support.email}`,
  });
  const text = `Reset your BioMe password with this link: ${resetUrl}\n\nThe link expires in 1 hour. If you didn’t ask for a reset, you can ignore this email.`;
  await deliverEmail({ email, subject: "Reset your BioMe password", html, text, failure: "Password reset email could not be delivered" });
}
