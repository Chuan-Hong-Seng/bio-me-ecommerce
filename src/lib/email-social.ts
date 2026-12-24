import { social } from "./store-config";

// The EMAIL_*_URL variables can still override the official pages.
const socialAccounts = [
  { label: "Facebook", url: process.env.EMAIL_FACEBOOK_URL || social.facebook },
  { label: "Instagram", url: process.env.EMAIL_INSTAGRAM_URL || social.instagram },
  { label: "TikTok", url: process.env.EMAIL_TIKTOK_URL || social.tiktok },
] as const;

export function escapeEmailHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

function publicSocialUrl(value?: string) {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

export function emailSocialLinks(_imageOrigin: string, preview = false) {
  const links = socialAccounts.flatMap(({ label, url }) => {
    const href = publicSocialUrl(url) || (preview ? "#social-preview" : "");
    return href ? [
      `<a href="${escapeEmailHtml(href)}" style="display:inline-block;margin:0 10px 8px;color:#faf8f3;text-decoration:none;font-size:12px;line-height:18px;font-weight:bold">${label}</a>`,
    ] : [];
  });
  if (!links.length) return "";
  return `<p id="social-preview" style="margin:0 0 12px">${links.join("")}</p>`;
}
