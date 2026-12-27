import { Suspense } from "react";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { DeliveryForm } from "@/components/admin/delivery-form";
import { requireAdmin } from "@/lib/admin-data";
import { readDelivery } from "@/lib/delivery-settings";

export const metadata = { title: "Delivery" };

async function Delivery() {
  await requireAdmin("/admin/delivery");
  return <DeliveryForm initial={await readDelivery()} />;
}

export default function DeliveryPage() {
  return (
    <>
      <PageHeader title="Delivery" text="Set what shoppers pay for delivery in Singapore, and which other countries we deliver to." />
      <Suspense fallback={<TableSkeleton />}>
        <Delivery />
      </Suspense>
    </>
  );
}
