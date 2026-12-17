import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin-data";
import { getProduct, listCategories } from "@/lib/catalog-data";
import { listCertificates } from "@/lib/certificates";
import { productFormOptions } from "@/lib/product-options";
import { uploadsEnabled } from "@/lib/storage";

export const metadata = { title: "Edit product" };

async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/products/${id}/edit`);
  const [product, categories, options, certificates] = await Promise.all([getProduct(id), listCategories(), productFormOptions(), listCertificates(id).catch(() => [])]);
  if (!product) notFound();
  return (
    <>
      <PageHeader title={product.name} text={product.categoryName ?? "No category"}>
        <DeleteProductButton id={product.id} name={product.name} />
      </PageHeader>
      <ProductForm
        product={product}
        certificates={certificates}
        categories={categories}
        options={options}
        uploadsEnabled={uploadsEnabled}
      />
    </>
  );
}

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]/edit">) {
  return (
    <>
      <Link href="/admin/products" className="-mb-2 inline-flex w-fit items-center gap-1 text-xs text-muted hover:text-ink">
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        Products
      </Link>
      <Suspense fallback={<TableSkeleton />}>
        <EditProduct params={params} />
      </Suspense>
    </>
  );
}
