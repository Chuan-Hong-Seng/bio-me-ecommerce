import { ArrowUpRight, FileCheck2, FileText } from "lucide-react";
import { publicCertificatesForSlug } from "@/lib/certificates";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Singapore" });

/** Uploaded files are often titled by their file name ("WhatsApp Image 2026…"); show a tidy label instead. */
const looksLikeFileName = (t: string) => /whatsapp|^img[_ -]|^scan|^dsc|screenshot|\.(pdf|jpe?g|png|webp|heic)$|\d{1,2}\.\d{2}\.\d{2}/i.test(t);
const certTitle = (t: string, i: number, n: number) => (!t.trim() || looksLikeFileName(t) ? (n > 1 ? `Certificate ${i + 1}` : "Product certificate") : t);

/** Lab results and certificates next to the buy box. Open to everyone, no sign-in. */
export async function ProductCertificates({ slug }: { slug: string }) {
  const published = await publicCertificatesForSlug(slug).catch(() => null);
  if (!published?.certificates.length) return null;
  const { certificates } = published;

  return (
    <section aria-labelledby="certificates-title" className="mt-4 overflow-hidden rounded-[20px] border border-line bg-white md:mt-5">
      <div className="flex items-center gap-3 border-b border-line bg-blush-soft/60 px-4 py-3 md:px-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-mint-deep">
          <FileCheck2 className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
        <div>
          <h2 id="certificates-title" className="font-display text-[14px] font-medium text-ink">
            Certificates and lab results
          </h2>
          <p className="text-xs text-ink-soft">Open any document to see it in full.</p>
        </div>
      </div>
      <ul className="divide-y divide-line px-4 md:px-5">
        {certificates.map((c, i) => (
          <li key={c.id}>
            <a href={`/api/certificates/${c.id}`} target="_blank" rel="noreferrer" className="group flex items-center gap-3 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mint text-berry-deep">
                <FileText className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-ink group-hover:text-berry">{certTitle(c.title, i, certificates.length)}</span>
                <span className="block text-[11px] text-muted">
                  {c.isPdf ? "PDF" : "Image"}
                  {c.validUntil && ` · Valid until ${date(`${c.validUntil}T00:00:00+08:00`)}`}
                </span>
              </span>
              <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-pill border border-line px-3 text-xs font-medium text-ink transition-colors group-hover:border-ink">
                View
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
