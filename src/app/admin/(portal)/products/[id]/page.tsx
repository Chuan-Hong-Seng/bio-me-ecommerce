import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AlignLeft,
  BadgeCheck,
  Cherry,
  ChevronLeft,
  Circle,
  CircleCheck,
  Clock,
  Eye,
  ImageIcon,
  ImageOff,
  Leaf,
  Link2,
  ListChecks,
  Package,
  Pencil,
  Pill,
  Scale,
  ShieldCheck,
  Sparkles,
  Tag,
  TriangleAlert,
  Truck,
  Utensils,
} from "lucide-react";
import { CertificateManager } from "@/components/admin/certificate-manager";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { ProductGallery } from "@/components/admin/product-gallery";
import { Card, TableSkeleton, buttonPrimary, buttonSecondary, money, sgDate } from "@/components/admin/admin-ui";
import { dietaryIcons } from "@/components/dietary-badges";
import { requireAdmin } from "@/lib/admin-data";
import { getProduct } from "@/lib/catalog-data";
import { listCertificates } from "@/lib/certificates";
import { uploadsEnabled } from "@/lib/storage";

export const metadata = { title: "Product details" };

type Icon = React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;

function Panel({ title, text, icon: Icon, aside, children }: { title: string; text?: string; icon: Icon; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 p-5 md:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-mint/60 text-berry-deep">
          <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] leading-8 font-medium text-ink">{title}</h2>
          {text && <p className="-mt-1 text-xs text-muted">{text}</p>}
        </div>
        {aside}
      </div>
      {children}
    </Card>
  );
}

function Missing({ children, href }: { children: React.ReactNode; href: string }) {
  return (
    <Link href={href} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-line px-4 py-3.5 text-[13px] text-muted transition-colors hover:border-ink hover:text-ink">
      {children}
      <span className="shrink-0 text-xs font-medium text-berry">Add</span>
    </Link>
  );
}

function Detail({ icon: Icon, label, children }: { icon: Icon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-faint" strokeWidth={1.7} aria-hidden />
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 truncate text-right text-[13px] text-ink">{children}</dd>
    </div>
  );
}

function Stat({ label, children, tone = "" }: { label: string; children: React.ReactNode; tone?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 py-3 sm:px-5 sm:first:pl-0">
      <span className="text-[11px] tracking-[0.06em] text-muted uppercase">{label}</span>
      <span className={`truncate text-[15px] font-medium text-ink tabular-nums ${tone}`}>{children}</span>
    </div>
  );
}

const chip = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs";
const empty = <span className="text-faint">—</span>;

async function ProductDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/products/${id}`);
  const [p, certificates] = await Promise.all([getProduct(id), listCertificates(id).catch(() => [])]);
  if (!p) notFound();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Singapore" });
  const edit = `/admin/products/${p.id}/edit`;
  const active = p.status === "active";
  const checks = [
    { label: "Photo", done: p.images.length > 0 },
    { label: "Category", done: p.categoryName !== null },
    { label: "Price", done: p.price !== null },
    { label: "Description", done: p.description.trim() !== "" },
    { label: "Highlights", done: p.highlights.length > 0 },
    { label: "How to use", done: p.howToUse.trim() !== "" },
  ];
  const done = checks.filter((c) => c.done).length;

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:p-6">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line-soft bg-[#fafaf6]">
            {p.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL on any host
              <img src={p.images[0]} alt="" className="h-full w-full object-contain p-1" />
            ) : (
              <ImageOff className="absolute inset-0 m-auto h-6 w-6 text-faint" aria-hidden />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`${chip} font-medium ${active ? "bg-success-soft text-success" : "bg-blush text-ink-soft"}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-success" : "bg-faint"}`} />
                {active ? "Active on shop" : "Draft · hidden from shop"}
              </span>
              {p.categoryName && <span className={`${chip} bg-blush-soft text-ink-soft`}>{p.categoryName}</span>}
              {!p.inStock && <span className={`${chip} bg-danger-soft font-medium text-danger`}>Out of stock</span>}
              {p.sale && (!p.sale.endsOn || p.sale.endsOn >= today) && <span className={`${chip} bg-sun font-medium text-wine`}>{p.sale.percentOff}% off</span>}
              {p.sale?.endsOn && p.sale.endsOn < today && <span className={`${chip} bg-blush text-ink-soft`}>Sale ended</span>}
            </div>
            <h1 className="text-xl font-medium tracking-[-0.01em] text-ink md:text-[22px]">{p.name}</h1>
            {p.tagline && <p className="-mt-1 text-[13px] text-muted">{p.tagline}</p>}
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            {active && (
              <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer" className={buttonSecondary}>
                <Eye className="h-4 w-4" strokeWidth={1.8} aria-hidden />
                View on shop
              </a>
            )}
            <Link href={edit} className={buttonPrimary}>
              <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden />
              Edit product
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-4 divide-line-soft border-t border-line-soft bg-[#fafaf6] px-5 sm:grid-cols-4 sm:divide-x md:px-6">
          <Stat label="Price">
            {p.price === null ? (
              <span className="text-danger">Not set</span>
            ) : p.sale && (!p.sale.endsOn || p.sale.endsOn >= today) ? (
              <>
                {money(Math.round(p.price * (1 - p.sale.percentOff / 100) * 100) / 100)}
                <span className="ml-1.5 text-xs font-normal text-muted">
                  <s>{money(p.price)}</s>
                </span>
              </>
            ) : (
              money(p.price)
            )}
          </Stat>
          <Stat label="Stock" tone={p.inStock ? "text-success" : "text-danger"}>
            {p.inStock ? "In stock" : "Out of stock"}
          </Stat>
          <Stat label="Size">{p.size || empty}</Stat>
          <Stat label="Last edited">{sgDate(p.updatedAt)}</Stat>
        </div>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Images" text={p.images.length ? `${p.images.length} photo${p.images.length === 1 ? "" : "s"} · the first one is the main image` : "No photos yet"} icon={ImageIcon}>
            <ProductGallery images={p.images} name={p.name} />
          </Panel>

          <CertificateManager productId={p.id} certificates={certificates} uploadsEnabled={uploadsEnabled} today={today} />

          <Panel title="About this product" text="Shown on the product page" icon={AlignLeft}>
            {p.description ? (
              <p className="text-[13px] leading-relaxed whitespace-pre-line text-ink-soft">{p.description}</p>
            ) : (
              <Missing href={edit}>No description yet.</Missing>
            )}
            <div className="flex flex-col gap-2 rounded-xl bg-blush-soft/70 p-4">
              <span className="flex items-center gap-2 text-xs font-medium text-ink">
                <Utensils className="h-3.5 w-3.5 text-berry" strokeWidth={1.8} aria-hidden />
                How to use
              </span>
              {p.howToUse ? <p className="text-[13px] leading-relaxed whitespace-pre-line text-ink-soft">{p.howToUse}</p> : <p className="text-[13px] text-muted">Not added yet.</p>}
            </div>
          </Panel>

          <Panel title="Highlights" text="Key benefits shown as cards" icon={Sparkles}>
            {p.highlights.length === 0 ? (
              <Missing href={edit}>No highlights yet.</Missing>
            ) : (
              <ol className="grid gap-3 sm:grid-cols-2">
                {p.highlights.map((h, i) => (
                  <li key={h.title} className="flex gap-3 rounded-xl border border-line-soft p-3.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mint text-[11px] font-medium text-berry-deep tabular-nums">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-ink">{h.title}</span>
                      {h.text && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{h.text}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Listing" text={done === checks.length ? "Everything is filled in" : `${done} of ${checks.length} filled in`} icon={ListChecks}>
            <span className="-mt-1 h-1.5 overflow-hidden rounded-full bg-line-soft">
              <span className={`block h-full rounded-full ${done === checks.length ? "bg-success" : "bg-berry"}`} style={{ width: `${(done / checks.length) * 100}%` }} />
            </span>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
              {checks.map((c) => (
                <li key={c.label} className={`flex items-center gap-2 text-[13px] ${c.done ? "text-ink-soft" : "text-muted"}`}>
                  {c.done ? <CircleCheck className="h-4 w-4 shrink-0 text-success" strokeWidth={1.8} aria-hidden /> : <Circle className="h-4 w-4 shrink-0 text-faint" strokeWidth={1.8} aria-hidden />}
                  {c.label}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Details" icon={Package}>
            <dl className="-my-2.5 divide-y divide-line-soft">
              <Detail icon={Tag} label="Category">{p.categoryName ?? empty}</Detail>
              <Detail icon={Pill} label="Format">{p.format || empty}</Detail>
              <Detail icon={Scale} label="Size">{p.size || empty}</Detail>
              <Detail icon={Cherry} label="Flavour">{p.flavour || empty}</Detail>
              <Detail icon={Truck} label="Delivery">{p.deliveryTime || empty}</Detail>
              <Detail icon={Link2} label="URL">
                <span className="font-mono text-xs text-ink-soft">/{p.slug}</span>
              </Detail>
              <Detail icon={Clock} label="Last edited">{sgDate(p.updatedAt, true)}</Detail>
            </dl>
          </Panel>

          <Panel title="Labels" text="Badges shown on the shop" icon={BadgeCheck}>
            <div className="flex flex-col gap-2">
              <h3 className="text-[11px] tracking-[0.06em] text-muted uppercase">Dietary</h3>
              {p.dietary.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {p.dietary.map((t) => {
                    const D = dietaryIcons[t] ?? Leaf;
                    return (
                      <li key={t} className={`${chip} bg-mint/60 text-berry-deep`}>
                        <D className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                        {t}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-[13px] text-faint">None</p>
              )}
            </div>
            <div className="flex flex-col gap-2 border-t border-line-soft pt-4">
              <h3 className="text-[11px] tracking-[0.06em] text-muted uppercase">Certifications</h3>
              {p.certifications.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {p.certifications.map((t) => (
                    <li key={t} className={`${chip} border border-line-soft bg-white text-ink-soft`}>
                      <ShieldCheck className="h-3.5 w-3.5 text-berry" strokeWidth={1.8} aria-hidden />
                      {t}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-faint">None</p>
              )}
            </div>
            <div className="flex flex-col gap-2 border-t border-line-soft pt-4">
              <h3 className="text-[11px] tracking-[0.06em] text-muted uppercase">Contains (allergens)</h3>
              {p.contains ? (
                <p className="flex items-start gap-2 rounded-lg bg-tint-gold px-3 py-2 text-[13px] text-gold-deep">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden />
                  {p.contains}
                </p>
              ) : (
                <p className="text-[13px] text-faint">Not added yet.</p>
              )}
            </div>
          </Panel>

          <Card className="flex items-center justify-between gap-3 border-danger/15 p-4">
            <span className="text-xs text-muted">Remove this product for good.</span>
            <span className="shrink-0 whitespace-nowrap">
              <DeleteProductButton id={p.id} name={p.name} />
            </span>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function ProductDetailsPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <>
      <Link href="/admin/products" className="-mb-2 inline-flex w-fit items-center gap-1 text-xs text-muted hover:text-ink">
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        Products
      </Link>
      <Suspense fallback={<TableSkeleton />}>
        <ProductDetails params={params} />
      </Suspense>
    </>
  );
}
