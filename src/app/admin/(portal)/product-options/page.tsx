import { Suspense } from "react";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { ProductOptionsManager } from "@/components/admin/product-options-manager";
import { requireAdmin } from "@/lib/admin-data";
import { listProductOptions } from "@/lib/product-options";

export const metadata = { title: "Product options" };

async function ProductOptionsAdmin() {
  await requireAdmin("/admin/product-options");
  return <ProductOptionsManager options={await listProductOptions()} />;
}

export default function ProductOptionsPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Product options" text="The choices offered when adding or editing a product." />
          <TableSkeleton />
        </>
      }
    >
      <ProductOptionsAdmin />
    </Suspense>
  );
}
