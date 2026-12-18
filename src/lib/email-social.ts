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

export function emailSocialLinks(imageOrigin: string, preview = false) {
  const links = socialAccounts.flatMap(({ label, url }) => {
    const href = publicSocialUrl(url) || (preview ? "#social-preview" : "");
    const icon = escapeEmailHtml(`${imageOrigin}/images/email-social/${label.toLowerCase()}.png`);
    return href ? [
      `<a href="${escapeEmailHtml(href)}" style="display:inline-block;margin:3px;padding:7px 10px;border:1px solid #ccd9cc;border-radius:20px;color:#294b3a;background:#fffdf9;text-decoration:none;font-size:12px;line-height:16px;font-weight:bold"><img src="${icon}" width="18" height="18" alt="" style="display:inline-block;width:18px;height:18px;vertical-align:middle;border:0;margin-right:5px"><span style="vertical-align:middle">${label}</span></a>`,
    ] : [];
  });
  if (!links.length) return "";
  return `<p id="social-preview" style="margin:0 0 5px;font-size:11px;line-height:16px;font-weight:bold;letter-spacing:1.1px;text-transform:uppercase;color:#4c6354">Find us on social</p><p style="margin:0 0 12px">${links.join(" ")}</p>`;
}
