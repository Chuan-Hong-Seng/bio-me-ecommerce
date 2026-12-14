import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { emailSocialLinks } from "@/lib/email-social";


const templates = {
  "verify-email": "Verify your email",
  "reset-password": "Reset your password",
  "order-confirmed": "Order confirmed",
  "order-shipped": "Order shipped",
} as const;

const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
  "X-Robots-Tag": "noindex",
};

export async function GET(_request: Request, { params }: { params: Promise<{ template?: string[] }> }) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const { template } = await params;
  if (!template?.length) {
    const links = Object.entries(templates).map(([slug, name]) => `<li><a href="/email-preview/${slug}">${name}</a></li>`).join("");
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BioMe email previews</title><style>body{background:#e9efe5;color:#263c30;font:16px/1.5 Arial,sans-serif;margin:0;padding:24px}main{max-width:540px;margin:30px auto;background:#fffdf9;border:1px solid #d4dece;border-radius:20px;padding:24px}h1{font:normal 30px Georgia,serif}ul{padding:0;list-style:none}a{display:block;padding:12px;color:#294b3a;border-bottom:1px solid #d4dece}</style></head><body><main><h1>BioMe email previews</h1><p>All templates use sample data.</p><ul>${links}</ul></main></body></html>`, { headers });
  }

  const [slug] = template;
  if (template.length !== 1 || !Object.hasOwn(templates, slug)) return new Response("Not found", { status: 404 });

  const directory = join(process.cwd(), "emails");
  const html = await readFile(join(directory, `${slug}.html`), "utf8");
  let orderItems = "";
  if (slug.startsWith("order-")) {
    const row = await readFile(join(directory, "order-item-row.html"), "utf8");
    orderItems = [
      { image: "/images/scenes/hair-health.jpg", name: "Hair Health Gummies" },
      { image: "/images/scenes/magnesium.jpg", name: "Magnesium Glycinate Gummies" },
    ].map(({ image, name }) => row.replace("{{image_url}}", image).replace("{{product_name}}", name).replace("{{quantity}}", "1")).join("");
  }

  const values: Record<string, string> = {
    site_url: "",
    first_name: "Jamie",
    verification_code: "123456",
    reset_url: "#",
    order_number: "BM-1042",
    order_total: "S$61.86",
    order_url: "#",
    support_url: "#",
    order_items_html: orderItems,
    social_links_html: emailSocialLinks("", true),
  };
  return new Response(html.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? ""), { headers });
}
