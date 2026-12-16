"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { requestCertificates, type RequestState } from "@/app/certificate-actions";

/** The "Request certificates" form on the product page. */
export function CertificateRequestForm({ slug, again }: { slug: string; again: boolean }) {
  const [state, action, pending] = useActionState<RequestState, FormData>(requestCertificates, {});
  const [showNote, setShowNote] = useState(false);
  if (state.ok)
    return (
      <p role="status" className="rounded-xl bg-mint/40 px-3.5 py-3 text-[13px] text-ink">
        Request sent. We&apos;ll review it soon. Check back on this page to view the certificates.
      </p>
    );
  return (
    <form action={action} className="flex flex-col gap-2.5">
      <input type="hidden" name="slug" value={slug} />
      {showNote ? (
        <textarea
          name="message"
          rows={2}
          maxLength={300}
          autoFocus
          placeholder="What do you need it for? e.g. Halal check for my family (optional)"
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[13px] text-ink placeholder:text-faint focus:border-berry focus:ring-4 focus:ring-berry/10 focus:outline-none"
        />
      ) : (
        <button type="button" onClick={() => setShowNote(true)} className="w-fit text-xs font-medium text-ink-soft underline decoration-line underline-offset-4 hover:text-berry">
          Add a note for our team
        </button>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-ink px-5 text-[13px] font-semibold tracking-wide text-white transition-colors hover:bg-berry disabled:opacity-60"
      >
        <Send className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        {pending ? "Sending…" : again ? "Request again" : "Request certificates"}
      </button>
      {state.error && <p className="text-xs text-danger">{state.error}</p>}
    </form>
  );
}
