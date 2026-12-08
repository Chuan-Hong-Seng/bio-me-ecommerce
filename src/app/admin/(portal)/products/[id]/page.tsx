import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, Pencil } from "lucide-react";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { ProductGallery } from "@/components/admin/product-gallery";
import { Card, PageHeader, TableSkeleton, buttonPrimary, money, sgDate } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin-data";
import { getProduct } from "@/lib/catalog-data";

export const metadata = { title: "Product details" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 md:p-6">
      <h2 className="mb-3 text-[15px] font-medium text-ink">{title}</h2>
      {children}
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-right text-[13px] text-ink">{children}</dd>
    </div>
  );
}

function Tags({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="text-[13px] text-muted">None</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <li key={t} className="rounded-full bg-blush-soft px-2.5 py-1 text-xs text-ink-soft">
          {t}
        </li>
      ))}
    </ul>
  );
}

const empty = <span className="text-muted">—</span>;

async function ProductDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/products/${id}`);
  const p = await getProduct(id);
  if (!p) notFound();

  return (
    <>
      <PageHeader title={p.name} text={p.tagline || (p.categoryName ?? "No category")}>
        <span className="flex gap-2">
          <DeleteProductButton id={p.id} name={p.name} />
          <Link href={`/admin/products/${p.id}/edit`} className={buttonPrimary}>
            <Pencil className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            Edit product
          </Link>
        </span>
      </PageHeader>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <Section title={`Images (${p.images.length})`}>
            <ProductGallery images={p.images} name={p.name} />
          </Section>

          <Section title="Description">
            {p.description ? <p className="text-[13px] leading-relaxed whitespace-pre-line text-ink-soft">{p.description}</p> : <p className="text-[13px] text-muted">No description yet.</p>}
          </Section>

          <Section title="Highlights">
            {p.highlights.length === 0 ? (
              <p className="text-[13px] text-muted">No highlights yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {p.highlights.map((h) => (
                  <li key={h.title} className="rounded-xl bg-blush-soft/60 p-3.5">
                    <p className="text-[13px] font-medium text-ink">{h.title}</p>
                    {h.text && <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{h.text}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="How to use">
            {p.howToUse ? <p className="text-[13px] leading-relaxed whitespace-pre-line text-ink-soft">{p.howToUse}</p> : <p className="text-[13px] text-muted">Not added yet.</p>}
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Summary">
            <dl className="divide-y divide-line-soft">
              <Row label="Status">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${p.status === "active" ? "bg-success-soft text-success" : "bg-blush text-ink-soft"}`}>
                  {p.status === "active" ? "Active" : "Draft"}
                </span>
              </Row>
              <Row label="Price">{p.price === null ? <span className="text-muted">Not set</span> : <span className="font-medium">{money(p.price)}</span>}</Row>
              <Row label="Stock">
                <span className={p.inStock ? "" : "text-danger"}>{p.inStock ? "In stock" : "Out of stock"}</span>
              </Row>
              <Row label="Category">{p.categoryName ?? empty}</Row>
              <Row label="Format">{p.format || empty}</Row>
              <Row label="Size">{p.size || empty}</Row>
              <Row label="Flavour">{p.flavour || empty}</Row>
              <Row label="URL name">
                <span className="font-mono text-xs">{p.slug}</span>
              </Row>
              <Row label="Last edited">{sgDate(p.updatedAt, true)}</Row>
            </dl>
          </Section>

          <Section title="Dietary">
            <Tags items={p.dietary} />
          </Section>
          <Section title="Certifications">
            <Tags items={p.certifications} />
          </Section>
          <Section title="Contains">
            <p className="text-[13px] leading-relaxed text-ink-soft">{p.contains || <span className="text-muted">Not added yet.</span>}</p>
          </Section>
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
