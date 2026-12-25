import { getCertificateFile } from "@/lib/certificates";
import { certificateViewUrl } from "@/lib/storage";

/** Opens a product certificate. Public: anyone on the product page can view the lab documents. */
export async function GET(_request: Request, ctx: RouteContext<"/api/certificates/[id]">) {
  const { id } = await ctx.params;
  const file = await getCertificateFile(id);
  if (!file) return new Response("Certificate not found.", { status: 404 });
  // S3 links expire after a few minutes, so each click gets a fresh one.
  const url = await certificateViewUrl(file.file_key, file.file_name);
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store" } });
}
