import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Eye, FileBadge, ImageOff, Package, Pencil, Plus, SearchX, Send } from "lucide-react";
import { Card, PageHeader, TableSkeleton, buttonPrimary, money, num, row, rowNumber, table, tableWrap, tbody, td, tdNo, th, thNo, thead } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin-data";
import { listCategories, productSorts, productsPerPage, searchProducts } from "@/lib/catalog-data";
import { todaySG } from "@/lib/promotions";
import { Pagination } from "@/components/admin/pagination";
import { UrlTableToolbar } from "@/components/admin/table-toolbar";

export const metadata = { title: "Products" };

const action =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-blush-soft";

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

const firstSteps = [
  { icon: Package, title: "Add the details", text: "Name, photos, price and label info." },
  { icon: FileBadge, title: "Upload certificates", text: "Halal, lab tests and so on. Kept private." },
  { icon: Send, title: "Publish", text: "Set it to Active to show it in the shop." },
];

/** Shown before any product exists: what to do, and the button to start. */
function FirstProduct() {
  return (
    <div className="flex flex-col items-center gap-6 px-5 py-14 text-center md:py-16">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-mint/50">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-berry-deep shadow-[0_2px_10px_rgb(0_0_0/0.06)]">
          <Package className="h-6 w-6" strokeWidth={1.7} aria-hidden />
        </span>
      </span>
      <div className="flex flex-col gap-1.5">
        <h3 className="text-lg font-medium text-ink">No products yet</h3>
        <p className="max-w-[420px] text-[13px] leading-relaxed text-ink-soft">Add your first product to start selling. The shop shows a “coming soon” message until a product is active.</p>
      </div>
      <ol className="grid w-full max-w-[720px] gap-3 text-left sm:grid-cols-3">
        {firstSteps.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-xl border border-line-soft bg-[#fafaf6] p-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-berry-deep shadow-[0_1px_3px_rgb(0_0_0/0.06)]">
              <s.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-ink">
                {i + 1}. {s.title}
              </span>
              <span className="block text-xs text-ink-soft">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <Link href="/admin/products/new" className={buttonPrimary}>
        <Plus className="h-4 w-4" strokeWidth={2} aria-hidden />
        Add your first product
      </Link>
    </div>
  );
}

function NoMatch() {
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blush-soft text-ink-soft">
        <SearchX className="h-5 w-5" strokeWidth={1.8} aria-hidden />
      </span>
      <div>
        <h3 className="text-[15px] font-medium text-ink">No products match these filters</h3>
        <p className="mt-1 text-[13px] text-ink-soft">Try another word, or clear the filters to see everything.</p>
      </div>
      <Link href="/admin/products" className="text-[13px] font-medium text-berry hover:text-ink">
        Clear filters
      </Link>
    </div>
  );
}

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
      {/* Nothing to filter until the first product exists. */}
      {(total > 0 || Object.values(filters).some((v) => v && v !== 1)) && (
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
      )}
      {products.length === 0 ? (
        total === 0 ? <FirstProduct /> : <NoMatch />
      ) : (
        <div className={tableWrap}>
          <table className={`${table} min-w-[860px]`}>
            <thead className={thead}>
              <tr>
                <th className={thNo}>No.</th>
                <th className={th}>Product</th>
                <th className={th}>Category</th>
                <th className={th}>Status</th>
                <th className={th}>Stock</th>
                <th className={`${th} text-right`}>Price</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className={tbody}>
              {products.map((p, i) => (
                <tr key={p.id} className={row}>
                  <td className={tdNo}>{rowNumber(page, productsPerPage, i)}</td>
                  <td className={td}>
                    <span className="flex items-center gap-3">
                      <Thumb src={p.images[0]} />
                      <span className="min-w-0">
                        <Link href={`/admin/products/${p.id}`} className="block font-medium hover:text-berry">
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
                  <td className={`${td} ${num} text-right font-medium`}>
                    {p.price === null ? (
                      <span className="font-normal text-muted">Not set</span>
                    ) : p.sale && (!p.sale.endsOn || p.sale.endsOn >= todaySG()) ? (
                      <span className="flex flex-col items-end gap-0.5">
                        <span>{money(Math.round(p.price * (1 - p.sale.percentOff / 100) * 100) / 100)}</span>
                        <span className="text-[11px] font-medium text-berry">{p.sale.percentOff}% off</span>
                      </span>
                    ) : p.sale ? (
                      <span className="flex flex-col items-end gap-0.5">
                        <span>{money(p.price)}</span>
                        <span className="text-[11px] font-medium text-muted">Sale ended</span>
                      </span>
                    ) : (
                      money(p.price)
                    )}
                  </td>
                  <td className={`${td} text-right`}>
                    <span className="inline-flex gap-1.5">
                      <Link href={`/admin/products/${p.id}`} aria-label={`View details of ${p.name}`} className={action}>
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                        View
                      </Link>
                      <Link href={`/admin/products/${p.id}/edit`} aria-label={`Edit ${p.name}`} className={action}>
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                        Edit
                      </Link>
                    </span>
                  </td>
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
      <PageHeader title="Products" text="Everything in the shop. Use View for details or Edit to make changes.">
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
