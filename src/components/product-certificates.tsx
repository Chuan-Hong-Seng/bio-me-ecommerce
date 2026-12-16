import Link from "next/link";
import { ArrowUpRight, Clock, FileCheck2, FileText, Lock, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { certificateStateForProduct } from "@/lib/certificates";
import { CertificateRequestForm } from "./certificate-request";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Singapore" });

/**
 * "Product certificates" box on the product page. Per shopper, so it renders
 * at request time inside a Suspense boundary.
 */
export async function ProductCertificates({ slug }: { slug: string }) {
  const session = await getSession();
  const state = await certificateStateForProduct(slug, session?.user.id ?? null).catch(() => null);
  if (!state) return null;
  const { certificates, request, open } = state;
  const pending = request?.status === "pending";
  const declined = request?.status === "declined";
  const ended = request?.status === "approved" && !open;

  return (
    <section aria-labelledby="certificates-title" className="mt-6 overflow-hidden rounded-[20px] border border-line bg-white md:mt-8">
      <div className="flex items-start gap-3 border-b border-line bg-blush-soft/60 px-4 py-3.5 md:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-mint-deep">
          {open ? <FileCheck2 className="h-4 w-4" strokeWidth={1.8} aria-hidden /> : <ShieldCheck className="h-4 w-4" strokeWidth={1.8} aria-hidden />}
        </span>
        <div>
          <h2 id="certificates-title" className="font-display text-[15px] font-medium text-ink">
            Product certificates
          </h2>
          <p className="text-xs text-ink-soft">
            {open ? `You can view these until ${date(request!.accessUntil!)}.` : "Want proof? Ask to see our certificates. Our team reviews each request."}
          </p>
        </div>
      </div>

      <ul className="divide-y divide-line px-4 md:px-5">
        {certificates.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-3">
            <FileText className={`h-4 w-4 shrink-0 ${open ? "text-berry" : "text-faint"}`} strokeWidth={1.8} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] text-ink">{c.title}</span>
              {c.validUntil && <span className="block text-[11px] text-muted">Valid until {date(`${c.validUntil}T00:00:00+08:00`)}</span>}
            </span>
            {open ? (
              <a
                href={`/api/certificates/${c.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-pill border border-line px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
              >
                View
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            ) : (
              <Lock className="h-3.5 w-3.5 shrink-0 text-faint" strokeWidth={1.8} aria-label="Locked" />
            )}
          </li>
        ))}
      </ul>

      {!open && (
        <div className="border-t border-line px-4 py-4 md:px-5">
          {!session ? (
            <Link
              href={`/sign-in?next=${encodeURIComponent(`/products/${slug}`)}`}
              className="inline-flex h-11 w-full items-center justify-center rounded-pill bg-ink px-5 text-[13px] font-semibold tracking-wide text-white transition-colors hover:bg-berry"
            >
              Sign in to request certificates
            </Link>
          ) : pending ? (
            <p className="flex items-start gap-2.5 rounded-xl bg-sun/25 px-3.5 py-3 text-[13px] text-ink">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#8a5a00]" strokeWidth={1.8} aria-hidden />
              <span>
                Request sent on {date(request!.createdAt)}. We&apos;ll review it soon. Check back here to view the certificates.
              </span>
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {declined && (
                <p className="rounded-xl bg-blush px-3.5 py-2.5 text-xs text-ink-soft">
                  Your last request wasn&apos;t approved{request!.reply ? `: “${request!.reply}”` : "."} You can ask again.
                </p>
              )}
              {ended && <p className="rounded-xl bg-blush px-3.5 py-2.5 text-xs text-ink-soft">Your access has ended. Ask again to view the certificates.</p>}
              <CertificateRequestForm slug={slug} again={declined || ended} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
