import { Suspense } from "react";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { SearchManager } from "@/components/admin/search-manager";
import { requireAdmin } from "@/lib/admin-data";
import { listKeywords, listSearchTerms } from "@/lib/search-data";

export const metadata = { title: "Search" };

async function SearchAdmin() {
  await requireAdmin("/admin/search");
  const [keywords, { terms, total, zero, now }] = await Promise.all([listKeywords(), listSearchTerms()]);
  return <SearchManager keywords={keywords} terms={terms} total={total} zero={zero} now={now} />;
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Search" text="Pick the popular searches shoppers see, and learn what they look for." />
          <TableSkeleton />
        </>
      }
    >
      <SearchAdmin />
    </Suspense>
  );
}
