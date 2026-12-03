import { addToWishlist, getWishlist, removeFromWishlist } from "@/lib/account-data";
import { getSession } from "@/lib/auth";
import { getProduct } from "@/lib/products";

async function userId() {
  const session = await getSession();
  return session?.user.id ?? null;
}

export async function GET() {
  const id = await userId();
  if (!id) return Response.json({ items: [] });
  return Response.json({ items: await getWishlist(id) });
}

/** Body: { slug } for one product, or { slugs: [] } to merge a guest wishlist. */
async function change(request: Request, op: "add" | "remove") {
  const id = await userId();
  if (!id) return Response.json({ error: "Sign in to save products to your account." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { slug?: unknown; slugs?: unknown } | null;
  const slugs = (Array.isArray(body?.slugs) ? body.slugs : [body?.slug])
    .filter((s): s is string => typeof s === "string" && !!getProduct(s))
    .slice(0, 100);
  if (!slugs.length) return Response.json({ error: "Unknown product." }, { status: 400 });
  for (const slug of slugs) {
    if (op === "add") await addToWishlist(id, slug);
    else await removeFromWishlist(id, slug);
  }
  return Response.json({ items: await getWishlist(id) });
}

export const POST = (request: Request) => change(request, "add");
export const DELETE = (request: Request) => change(request, "remove");
