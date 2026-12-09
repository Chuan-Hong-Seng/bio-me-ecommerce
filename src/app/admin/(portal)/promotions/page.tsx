import { Suspense } from "react";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { PromoManager } from "@/components/admin/promo-manager";
import { requireAdmin } from "@/lib/admin-data";
import { listPromos } from "@/lib/promo-data";

export const metadata = { title: "Promotions" };

async function Promotions() {
  await requireAdmin("/admin/promotions");
  const { promos } = await listPromos();
  return <PromoManager promos={promos} />;
}

export default function PromotionsPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Promotions" text="Promo codes shoppers can use in the cart." />
          <TableSkeleton />
        </>
      }
    >
      <Promotions />
    </Suspense>
  );
}
