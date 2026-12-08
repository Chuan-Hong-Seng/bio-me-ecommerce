import { Suspense } from "react";
import { CategoryManager } from "@/components/admin/category-manager";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/admin-data";
import { listCategories } from "@/lib/catalog-data";

export const metadata = { title: "Categories" };

async function Categories() {
  await requireAdmin("/admin/categories");
  return <CategoryManager categories={await listCategories()} />;
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Categories" text="Group products so shoppers can browse by what they need." />
          <TableSkeleton />
        </>
      }
    >
      <Categories />
    </Suspense>
  );
}
