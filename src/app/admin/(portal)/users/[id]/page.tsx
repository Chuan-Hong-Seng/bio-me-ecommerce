import { Suspense } from "react";
import { TableSkeleton } from "@/components/admin/admin-ui";
import { AccountProfile } from "@/components/admin/account-profile";

export const metadata = { title: "User profile" };

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AccountProfile id={id} expect="admin" />;
}

export default function UserProfilePage({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}
