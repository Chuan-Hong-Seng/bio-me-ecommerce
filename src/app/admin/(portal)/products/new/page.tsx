import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin-data";
import { listCategories } from "@/lib/catalog-data";
import { productFormOptions } from "@/lib/product-options";
import { uploadsEnabled } from "@/lib/storage";

export const metadata = { title: "Add product" };

async function NewProduct() {
  await requireAdmin("/admin/products/new");
  const [categories, options] = await Promise.all([listCategories(), productFormOptions()]);
  return (
    <ProductForm
      categories={categories}
      options={options}
      uploadsEnabled={uploadsEnabled}
    />
  );
}

export default function NewProductPage() {
  return (
    <>
      <Link href="/admin/products" className="-mb-2 inline-flex w-fit items-center gap-1 text-xs text-muted hover:text-ink">
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        Products
      </Link>
      <PageHeader title="Add product" text="New products start as drafts. Publish when the details and photos are ready." />
      <Suspense fallback={<TableSkeleton />}>
        <NewProduct />
      </Suspense>
    </>
  );
}
