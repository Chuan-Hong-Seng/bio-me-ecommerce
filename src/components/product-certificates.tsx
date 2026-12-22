import Link from "next/link";
import { ArrowUpRight, Clock, Eye, FileCheck2, FileText, Lock, Send, ShieldCheck, UserCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { ACCESS_DAYS, certificateStateForProduct, publicCertificatesForSlug } from "@/lib/certificates";
import { CertificateRequestForm } from "./certificate-request";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Singapore" });

/** Uploaded files are often titled by their file name ("WhatsApp Image 2026…"); show a tidy label instead. */
const looksLikeFileName = (t: string) => /whatsapp|^img[_ -]|^scan|^dsc|screenshot|\.(pdf|jpe?g|png|webp|heic)$|\d{1,2}\.\d{2}\.\d{2}/i.test(t);
const certTitle = (t: string, i: number, n: number) => (!t.trim() || looksLikeFileName(t) ? (n > 1 ? `Certificate ${i + 1}` : "Product certificate") : t);

const requestSteps = [
  { icon: Send, text: "Send a request" },
  { icon: UserCheck, text: "Our team reviews it" },
  { icon: Eye, text: `View for ${ACCESS_DAYS} days` },
];

/**
 * "Product certificates" box on the product page. Per shopper, so it renders
 * at request time inside a Suspense boundary.
 */
export async function ProductCertificates({ slug }: { slug: string }) {
  const published = await publicCertificatesForSlug(slug).catch(() => null);
  if (!published) return null;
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

      {open ? (
        <ul className="divide-y divide-line px-4 md:px-5">
          {certificates.map((c, i) => (
            <li key={c.id} className="flex items-center gap-3 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mint text-berry-deep">
                <FileText className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-ink">{certTitle(c.title, i, certificates.length)}</span>
                {c.validUntil && <span className="block text-[11px] text-muted">Valid until {date(`${c.validUntil}T00:00:00+08:00`)}</span>}
              </span>
              <a
                href={`/api/certificates/${c.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-pill border border-line px-3 text-xs font-medium text-ink transition-colors hover:border-ink"
              >
                View
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col gap-4 px-4 pt-4 md:px-5">
          {/* Locked preview: how many documents there are, never their names. */}
          <div className="flex items-center gap-4">
            <span aria-hidden className="relative h-14 w-12 shrink-0">
              {certificates.length > 1 && <span className="absolute top-0 left-2 h-12 w-10 rotate-6 rounded-md border border-line bg-blush-soft" />}
              <span className="absolute bottom-0 left-0 flex h-12 w-10 flex-col gap-1 rounded-md border border-line bg-white p-1.5 shadow-sm">
                <span className="h-1 w-5 rounded-full bg-line" />
                <span className="h-1 w-6 rounded-full bg-line-soft" />
                <span className="h-1 w-4 rounded-full bg-line-soft" />
              </span>
              <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white ring-2 ring-white">
                <Lock className="h-2.5 w-2.5" strokeWidth={2.4} />
              </span>
            </span>
            <span className="text-[13px] leading-snug text-ink-soft">
              <span className="block text-[14px] font-medium text-ink">
                {certificates.length} {certificates.length === 1 ? "certificate" : "certificates"} on file
              </span>
              Quality and compliance documents for this product, shared on request.
            </span>
          </div>
          <ol className="grid grid-cols-3 gap-2">
            {requestSteps.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex flex-col items-center gap-1.5 rounded-xl bg-blush-soft/70 px-2 py-3 text-center">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-mint-deep">
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                </span>
                <span className="text-[11px] leading-tight text-ink-soft">
                  <span className="font-semibold text-ink">{i + 1}.</span> {text}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {!open && (
        <div className="px-4 py-4 md:px-5">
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
