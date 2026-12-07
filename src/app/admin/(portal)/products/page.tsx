import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ImageOff, Plus } from "lucide-react";
import { Card, PageHeader, TableSkeleton, buttonPrimary, money, td, th } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin-data";
import { listProducts } from "@/lib/catalog-data";

export const metadata = { title: "Products" };

function Thumb({ src }: { src?: string }) {
  if (!src) {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blush text-faint">
        <ImageOff className="h-4 w-4" aria-hidden />
      </span>
    );
  }
  return src.startsWith("/") ? (
    <Image src={src} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL on any host
    <img src={src} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
  );
}

async function SavedNotice({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const { saved } = await searchParams;
  if (typeof saved !== "string") return null;
  return <p role="status" className="rounded-lg bg-success-soft px-4 py-2.5 text-[13px] text-success">“{saved}” saved.</p>;
}

async function Products() {
  await requireAdmin("/admin/products");
  const products = await listProducts();
  const unpriced = products.filter((p) => p.price === null).length;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-5 py-4 md:px-6">
        <h2 className="text-[15px] font-medium text-ink">All products</h2>
        <span className="text-xs text-muted">
          {products.length} total{unpriced ? ` · ${unpriced} without a price` : ""}
        </span>
      </div>
      {products.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13px] text-muted">No products yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="bg-blush-soft/60">
              <tr>
                <th className={th}>Product</th>
                <th className={th}>Category</th>
                <th className={th}>Status</th>
                <th className={th}>Stock</th>
                <th className={`${th} text-right`}>Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {products.map((p) => (
                <tr key={p.id} className="relative transition-colors hover:bg-blush-soft/50">
                  <td className={td}>
                    <span className="flex items-center gap-3">
                      <Thumb src={p.images[0]} />
                      <span className="min-w-0">
                        <Link href={`/admin/products/${p.id}`} className="block font-medium after:absolute after:inset-0 hover:text-berry">
                          {p.name}
                        </Link>
                        <span className="block text-xs text-muted">{[p.format, p.size].filter(Boolean).join(" · ")}</span>
                      </span>
                    </span>
                  </td>
                  <td className={`${td} text-ink-soft`}>{p.categoryName ?? "—"}</td>
                  <td className={td}>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${p.status === "active" ? "bg-success-soft text-success" : "bg-blush text-ink-soft"}`}
                    >
                      {p.status === "active" ? "Active" : "Draft"}
                    </span>
                  </td>
                  <td className={`${td} ${p.inStock ? "text-ink-soft" : "text-danger"}`}>{p.inStock ? "In stock" : "Out of stock"}</td>
                  <td className={`${td} text-right font-medium`}>{p.price === null ? <span className="font-normal text-muted">Not set</span> : money(p.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <PageHeader title="Products" text="Everything in the shop. Click a product to edit it.">
        <Link href="/admin/products/new" className={buttonPrimary}>
          <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          Add product
        </Link>
      </PageHeader>
      <Suspense fallback={null}>
        <SavedNotice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<TableSkeleton />}>
        <Products />
      </Suspense>
    </>
  );
}
