"use client";

import { useState } from "react";
import { Copy, Ellipsis, Share2 } from "lucide-react";

const actionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border border-line bg-white px-4 text-sm font-medium text-wine hover:border-berry";

export function ProductShare({ name, url }: { name: string; url: string }) {
  const [status, setStatus] = useState("");
  const encodedUrl = encodeURIComponent(url);

  async function copyLink(platform?: string) {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(platform ? `Link copied. Paste it in ${platform}.` : "Link copied.");
    } catch {
      setStatus("Select the link above to copy it.");
    }
  }

  return (
    <details className="rounded-2xl border border-line bg-paper px-4">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-wine [&::-webkit-details-marker]:hidden">
        <Share2 className="size-4" aria-hidden /> Share product
      </summary>
      <div className="flex flex-col gap-3 pb-4">
        <input aria-label="Product link" readOnly value={url} onFocus={(event) => event.target.select()} className="h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-wine" />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => copyLink()} className={actionClass}>
            <Copy className="size-4" aria-hidden /> Copy link
          </button>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" title="Facebook" className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-[#0866ff] hover:border-current">
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
              <path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.8-1.8H18V2.4a24 24 0 0 0-2.7-.2c-2.7 0-4.6 1.7-4.6 4.8v2.5H8V13h2.7v9H14Z" />
            </svg>
          </a>
          <a href={`https://wa.me/?text=${encodedUrl}`} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp" title="WhatsApp" className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-[#12804c] hover:border-current">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="size-5" aria-hidden="true">
              <path d="M21 11.8a9 9 0 0 1-13.1 8l-4.8 1.3 1.3-4.6A9 9 0 1 1 21 11.8Z" />
              <path fill="currentColor" stroke="none" d="M8.4 7.1c-.6 0-1.4.7-1.4 1.9 0 3.1 4.7 7.7 7.7 7.7 1.2 0 2-.9 2-1.6 0-.4-2.2-1.6-2.6-1.6-.3 0-.8 1.1-1.2 1.1-.9 0-3.5-2.6-3.5-3.5 0-.4 1-.9 1-1.2 0-.4-1-2.8-2-2.8Z" />
            </svg>
          </a>
          <button type="button" onClick={() => copyLink("Instagram")} aria-label="Copy link for Instagram" title="Copy link for Instagram" className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-[#c13584] hover:border-current">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </button>
          <button type="button" onClick={() => copyLink("TikTok")} aria-label="Copy link for TikTok" title="Copy link for TikTok" className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-ink hover:border-current">
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
              <path d="M14 2h3c.3 2.4 1.8 4 4 4.3v3a8 8 0 0 1-4-1.4v7.6a5.5 5.5 0 1 1-5.5-5.5h.8v3h-.8a2.5 2.5 0 1 0 2.5 2.5V2Z" />
            </svg>
          </button>
          <button type="button" className={actionClass} onClick={async () => {
            try {
              if (!navigator.share) {
                await copyLink();
                return;
              }
              await navigator.share({ title: name, url });
            } catch (error) {
              if (!(error instanceof DOMException && error.name === "AbortError")) await copyLink();
            }
          }}>
            <Ellipsis className="size-4" aria-hidden /> More options
          </button>
        </div>
        <p role="status" className="empty:hidden text-sm text-berry">{status}</p>
      </div>
    </details>
  );
}
