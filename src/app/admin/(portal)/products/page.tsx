import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ImageOff, Plus } from "lucide-react";
import { Card, PageHeader, TableSkeleton, buttonPrimary, money, td, th } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin-data";
import { listCategories, productSorts, productsPerPage, searchProducts } from "@/lib/catalog-data";
import { Pagination } from "@/components/admin/pagination";
import { UrlTableToolbar } from "@/components/admin/table-toolbar";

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

type Search = Awaited<PageProps<"/admin/products">["searchParams"]>;
const one = (v: Search[string]) => (typeof v === "string" ? v : undefined);

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  await requireAdmin("/admin/products");
  const sp = await searchParams;
  const filters = {
    q: one(sp.q),
    category: one(sp.category),
    status: one(sp.status),
    stock: one(sp.stock),
    price: one(sp.price),
    sort: one(sp.sort),
    page: Number(one(sp.page)) || 1,
  };
  const [{ products, total, unpriced, matching, page, pageCount }, categories] = await Promise.all([searchProducts(filters), listCategories()]);

  const link = (p: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (k !== "page" && v) next.set(k, String(v));
    if (p > 1) next.set("page", String(p));
    const qs = next.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-5 py-4 md:px-6">
        <h2 className="text-[15px] font-medium text-ink">All products</h2>
        <span className="text-xs text-muted">
          {total} total{unpriced ? ` · ${unpriced} without a price` : ""}
        </span>
      </div>
      <UrlTableToolbar
        placeholder="Search name, URL name or format"
        filters={[
          {
            name: "category",
            label: "Category",
            options: [{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c.id, label: c.name })), { value: "none", label: "No category" }],
          },
          { name: "status", label: "Status", options: [{ value: "", label: "Any status" }, { value: "active", label: "Active" }, { value: "draft", label: "Draft" }] },
          { name: "stock", label: "Stock", options: [{ value: "", label: "Any stock" }, { value: "in", label: "In stock" }, { value: "out", label: "Out of stock" }] },
          { name: "price", label: "Price", options: [{ value: "", label: "Any price" }, { value: "set", label: "Price set" }, { value: "unset", label: "No price yet" }] },
        ]}
        sort={{ name: "sort", label: "Sort by", options: Object.entries(productSorts).map(([value, s]) => ({ value: value === "oldest" ? "" : value, label: s.label })) }}
      />
      {products.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13px] text-muted">{total === 0 ? "No products yet." : "No products match these filters."}</p>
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
      <Pagination page={page} pageCount={pageCount} total={matching} perPage={productsPerPage} link={link} />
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
        <Products searchParams={searchParams} />
      </Suspense>
    </>
  );
}
