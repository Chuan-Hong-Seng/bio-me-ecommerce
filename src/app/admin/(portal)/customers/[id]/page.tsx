import { Suspense } from "react";
import { TableSkeleton } from "@/components/admin/admin-ui";
import { AccountProfile } from "@/components/admin/account-profile";

export const metadata = { title: "Customer profile" };

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AccountProfile id={id} expect="customer" />;
}

export default function CustomerProfilePage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}
