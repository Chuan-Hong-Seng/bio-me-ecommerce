import { getSession, isAdmin } from "@/lib/auth";
import { getCertificateFile, hasAccess } from "@/lib/certificates";
import { certificateViewUrl } from "@/lib/storage";

/** Opens a certificate for staff, or for a shopper whose request was approved. */
export async function GET(_request: Request, ctx: RouteContext<"/api/certificates/[id]">) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session) return new Response("Please sign in to view certificates.", { status: 401 });
  const file = await getCertificateFile(id);
  if (!file) return new Response("Certificate not found.", { status: 404 });
  if (!isAdmin(session) && !(await hasAccess(session.user.id, String(file.product_id)))) {
    return new Response("Your access to this certificate hasn't been approved, or it has ended.", { status: 403 });
  }
  const url = await certificateViewUrl(file.file_key, file.file_name);
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } });
}
