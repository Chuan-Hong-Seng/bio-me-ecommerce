import { Suspense } from "react";
import { PageHeader, TableSkeleton } from "@/components/admin/admin-ui";
import { CertificateRequests } from "@/components/admin/certificate-requests";
import { requireAdmin } from "@/lib/admin-data";
import { listCertificateRequests } from "@/lib/certificates";

export const metadata = { title: "Certificate requests" };

async function RequestsAdmin() {
  await requireAdmin("/admin/certificate-requests");
  const { requests, now } = await listCertificateRequests();
  return <CertificateRequests requests={requests} now={now} />;
}

export default function CertificateRequestsPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Certificate requests" text="Customers ask to see a product's certificates." />
          <TableSkeleton />
        </>
      }
    >
      <RequestsAdmin />
    </Suspense>
  );
}
