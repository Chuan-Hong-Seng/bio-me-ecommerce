import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle, CalendarClock, ChevronRight, Clock, Heart, Package, Plus, Receipt, ShoppingBag, Tag, TrendingUp, Users, Wallet } from "lucide-react";
import { GoalChart, PaymentChart, RevenueChart, StatusChart } from "@/components/admin/charts";
import { Card, StatusBadge, TableSkeleton, UserAvatar, money, sgDate } from "@/components/admin/admin-ui";
import {
  CHART_DAYS,
  getDailySales,
  getPaymentSplit,
  getAdminCatalog,
  getProductSales,
  getPromoUsage,
  getSignupMethods,
  getStats,
  getStatusCounts,
  getWishlistCounts,
  listRecentOrders,
  requireAdmin,
  salesByGoal,
} from "@/lib/admin-data";
import { codeValueLabel, formatDay, todaySG } from "@/lib/promotions";

export const metadata = { title: "Dashboard" };

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const S3_PRODUCTS = "https://biome-assets-2026.s3.ap-southeast-1.amazonaws.com/products/";

function Section({
  title,
  text,
  icon: Icon,
  action,
  children,
  className = "",
}: {
  title: string;
  text?: string;
  icon?: React.ElementType;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`flex min-w-0 flex-col p-4 md:p-6 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3 md:mb-5">
        <div className="flex min-w-0 items-start gap-2.5 md:gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint text-berry-deep">
              <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
            </span>
          )}
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-[15px] font-medium text-ink">{title}</h2>
            {text && <p className="text-xs leading-relaxed text-muted">{text}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

function Tile({
  label,
  value,
  note,
  icon: Icon,
  tone = "plain",
}: {
  label: string;
  value: string;
  note: string;
  icon: React.ElementType;
  tone?: "plain" | "mint" | "warn";
}) {
  const skin =
    tone === "mint"
      ? "border-transparent bg-mint"
      : tone === "warn"
        ? "border-transparent bg-[#f7efe4]"
        : "";
  return (
    <Card className={`flex min-w-0 flex-col gap-3 p-3.5 md:gap-4 md:p-5 ${skin}`}>
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-xs leading-snug text-muted">{label}</span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone === "plain" ? "bg-blush text-berry" : "bg-white/80 text-berry-deep"}`}>
          <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
      </span>
      <span className="truncate text-[22px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[26px] md:text-[30px]">{value}</span>
      <span className={`text-xs leading-snug ${tone === "warn" ? "font-medium text-ink-soft" : "text-muted"}`}>{note}</span>
    </Card>
  );
}

/** Small empty state inside a dashboard card. */
function SectionEmpty({ icon: Icon, title, text, href, cta }: { icon: React.ElementType; title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-center gap-2.5 py-8 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blush-soft text-ink-soft">
        <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden />
      </span>
      <span className="text-[13px] font-medium text-ink">{title}</span>
      <span className="max-w-[280px] text-xs leading-relaxed text-muted">{text}</span>
      {href && cta && (
        <Link href={href} className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink hover:border-ink">
          <Plus className="h-3.5 w-3.5" aria-hidden />
          {cta}
        </Link>
      )}
    </div>
  );
}

function ProductThumb({ src, size = "md" }: { src?: string | null; size?: "sm" | "md" }) {
  const box = size === "sm" ? "relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border-2 border-white bg-blush" : "relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-blush";
  if (!src) {
    return (
      <span className={`${box} flex items-center justify-center text-faint`}>
        <Package className="h-4 w-4" aria-hidden />
      </span>
    );
  }
  if (src.startsWith("/") || src.startsWith(S3_PRODUCTS)) {
    return (
      <span className={box}>
        <Image src={src} alt="" fill sizes={size === "sm" ? "32px" : "48px"} className="object-cover" />
      </span>
    );
  }
  return (
    <span className={box}>
      {/* eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL on any host */}
      <img src={src} alt="" className="h-full w-full object-cover" />
    </span>
  );
}

function RecentOrdersList({
  orders,
  imageBySlug,
}: {
  orders: Awaited<ReturnType<typeof listRecentOrders>>;
  imageBySlug: Map<string, string | null>;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {orders.map((o) => {
        const thumbs = o.items
          .map((item) => imageBySlug.get(item.slug))
          .filter((src): src is string => Boolean(src))
          .slice(0, 3);
        const itemCount = o.items.reduce((n, item) => n + item.quantity, 0);
        const firstItem = o.items[0]?.name;
        return (
          <li key={o.number}>
            <Link
              href={`/admin/orders/${o.number}`}
              className="group flex min-w-0 items-center gap-2.5 rounded-2xl border border-line-soft bg-[#fafaf6] px-3 py-3 transition-colors hover:border-line hover:bg-blush-soft md:gap-4 md:px-4"
            >
              <span className="hidden sm:block">
                <UserAvatar name={o.customer.name} email={o.customer.email} image={o.customer.image} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[13px] font-semibold tracking-[0.01em] text-ink group-hover:text-berry">{o.number}</span>
                  <StatusBadge status={o.status} />
                  {!o.customer.id && <span className="rounded-full bg-blush px-1.5 py-px text-[10px] font-medium text-muted">Guest</span>}
                </span>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="flex shrink-0 -space-x-2">
                    {thumbs.length ? (
                      thumbs.map((src, i) => <ProductThumb key={`${o.number}-${i}`} src={src} size="sm" />)
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blush text-faint">
                        <Package className="h-3.5 w-3.5" aria-hidden />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-ink">{o.customer.name || "No name"}</span>
                    <span className="block truncate text-xs text-muted">
                      {firstItem ?? "No items"}
                      {itemCount > 1 ? ` · ${itemCount} items` : itemCount === 1 ? " · 1 item" : ""}
                      {` · ${sgDate(o.createdAt)}`}
                    </span>
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className={`text-[13px] font-semibold tabular-nums sm:text-[14px] ${o.status === "cancelled" ? "text-faint line-through" : "text-ink"}`}>{money(o.total)}</span>
                <span className="hidden max-w-[120px] truncate text-[11px] text-muted sm:block">{o.paymentMethod}</span>
              </span>
              <ChevronRight className="hidden h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink sm:block" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ProductRevenueList({
  data,
}: {
  data: { id: string; slug: string; name: string; image: string | null; units: number; revenue: number }[];
}) {
  const max = Math.max(...data.map((p) => p.revenue), 1);
  return (
    <ul className="flex flex-col gap-1">
      {data.map((p, i) => (
        <li key={p.slug}>
          <Link href={`/admin/products/${p.id}`} className="flex min-w-0 items-center gap-2.5 rounded-xl px-0.5 py-2 transition-colors hover:bg-blush-soft sm:gap-3 sm:px-1.5">
            <span className="hidden w-5 shrink-0 text-center text-[11px] font-medium text-faint sm:block">{i + 1}</span>
            <ProductThumb src={p.image} />
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex min-w-0 items-baseline justify-between gap-2">
                <span className="min-w-0 truncate text-[13px] font-medium text-ink">{p.name}</span>
                <span className="shrink-0 text-[13px] font-medium tabular-nums text-ink">{money(p.revenue)}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-blush">
                  <span className="block h-full rounded-full bg-[#1f8a5c]" style={{ width: `${(p.revenue / max) * 100}%` }} />
                </span>
                <span className="shrink-0 text-[11px] text-muted">{p.units} sold</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function Dashboard() {
  const { user } = await requireAdmin("/admin");
  const catalog = await getAdminCatalog();
  const { products } = catalog;
  const [stats, daily, statuses, productSales, payments, wishlist, promos, signups, recent] = await Promise.all([
    getStats(),
    getDailySales(),
    getStatusCounts(),
    getProductSales(catalog),
    getPaymentSplit(),
    getWishlistCounts(catalog),
    getPromoUsage(),
    getSignupMethods(),
    listRecentOrders(6),
  ]);
  const today = todaySG();
  const cancelled = statuses.find((s) => s.status === "cancelled")?.orders ?? 0;
  const avg = stats.orders - cancelled > 0 ? stats.revenue / (stats.orders - cancelled) : 0;
  const unpriced = products.filter((p) => p.price === null).length;
  const activeSales = products
    .filter((p) => p.sale && (!p.sale.endsOn || p.sale.endsOn >= today))
    .map((p) => ({ ...p.sale!, name: p.name }));
  const maxSaves = Math.max(...wishlist.map((w) => w.saves), 1);
  const totalSaves = wishlist.reduce((t, w) => t + w.saves, 0);
  const longDate = new Date(`${today}T00:00:00+08:00`).toLocaleDateString("en-SG", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Singapore" });

  const goalSales = salesByGoal(productSales, catalog);
  const imageBySlug = new Map(products.map((p) => [p.slug, p.image]));
  const attention = [
    products.length === 0 && { icon: Package, title: "No products in the shop yet", text: "The shop shows “coming soon” until you add and publish a product." },
    stats.pending > 0 && { icon: Clock, title: `${stats.pending} order${stats.pending === 1 ? "" : "s"} waiting to confirm`, text: "Check the payment, then confirm and pack." },
    unpriced > 0 && { icon: AlertCircle, title: `${unpriced} of ${products.length} products have no price`, text: "Shoppers see “Price coming soon” and can’t check out." },
    ...activeSales
      .filter((s) => s.endsOn)
      .map((s) => ({ icon: CalendarClock, title: `${s.name} sale ends ${formatDay(s.endsOn!)}`, text: `${s.percentOff}% off · ${daysBetween(today, s.endsOn!)} days left` })),
  ].filter(Boolean) as { icon: React.ElementType; title: string; text: string }[];

  return (
    <>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs text-muted">{longDate}</p>
          <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink sm:text-[24px] md:text-[28px]">Welcome back, {user.name.split(" ")[0]}</h1>
          <p className="text-sm text-muted">A quick look at sales, orders and what needs packing.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Link href="/admin/orders" className="inline-flex h-10 items-center justify-center rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink transition-colors hover:border-ink">
            Orders
          </Link>
          <Link href="/admin/products/new" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-medium text-white transition-colors hover:bg-berry">
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Add product
          </Link>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2.5 md:gap-4 xl:grid-cols-4">
        <Tile tone="mint" icon={TrendingUp} label={`Revenue · ${CHART_DAYS} days`} value={money(stats.revenue30)} note={`${money(stats.revenue)} all time`} />
        <Tile tone={stats.pending > 0 ? "warn" : "plain"} icon={Receipt} label="Orders" value={stats.orders.toLocaleString()} note={`${stats.pending} waiting to confirm`} />
        <Tile icon={Wallet} label="Average order" value={money(avg)} note="Excludes cancelled orders" />
        <Tile icon={Users} label="Customers" value={stats.customers.toLocaleString()} note={`${stats.newCustomers} new · ${signups.google} via Google`} />
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <Section title="Revenue" text={`Per day, last ${CHART_DAYS} days · cancelled orders excluded`} className="lg:col-span-2">
          <RevenueChart data={daily} />
        </Section>
        <Section title="Needs attention" text="From orders, products and promotions">
          {attention.length === 0 ? (
            <p className="rounded-xl bg-mint/70 px-4 py-6 text-center text-[13px] text-berry-deep">All clear.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {attention.map((a) => (
                <li key={a.title} className="flex min-w-0 gap-3 rounded-xl bg-blush-soft px-3 py-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-berry">
                    <a.icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[13px] font-medium break-words text-ink">{a.title}</span>
                    <span className="text-xs text-muted">{a.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Section
          icon={ShoppingBag}
          title="Revenue by product"
          text={`${products.length} product${products.length === 1 ? "" : "s"} · all time`}
          action={
            products.length > 0 ? (
              <Link href="/admin/products" className="shrink-0 pt-1 text-[13px] font-medium text-berry hover:text-ink">
                Catalogue
              </Link>
            ) : null
          }
        >
          {products.length === 0 ? (
            <SectionEmpty icon={Package} title="No products yet" text="Sales for each product show here once you add products." href="/admin/products/new" cta="Add product" />
          ) : (
            <ProductRevenueList data={productSales} />
          )}
        </Section>
        <Section icon={TrendingUp} title="Revenue by shopping goal" text="The goals shoppers browse by on the shop page">
          {goalSales.some((g) => g.revenue > 0) ? (
            <GoalChart data={goalSales} />
          ) : (
            <SectionEmpty icon={TrendingUp} title="No goal sales yet" text="Revenue for Beauty, Immunity and other goals shows here once their products sell." />
          )}
        </Section>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <Section icon={Heart} title="Most wishlisted" text={`${totalSaves} saves across all shoppers`}>
          {totalSaves === 0 ? (
            <SectionEmpty icon={Heart} title="Nothing saved yet" text="Products shoppers heart show here, most saved first." />
          ) : (
            <ul className="flex flex-col gap-1">
              {wishlist.map((w) => (
                <li key={w.slug}>
                  <Link href={`/admin/products/${w.id}`} className="flex min-w-0 items-center gap-3 rounded-xl px-1 py-1.5 transition-colors hover:bg-blush-soft">
                    <ProductThumb src={w.image} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex min-w-0 items-baseline justify-between gap-2">
                        <span className="min-w-0 truncate text-[13px] text-ink">{w.name}</span>
                        <span className="shrink-0 text-xs font-medium text-ink">{w.saves}</span>
                      </span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-blush">
                        <span className="block h-full rounded-full bg-[#1f8a5c]" style={{ width: `${(w.saves / maxSaves) * 100}%` }} />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section icon={Wallet} title="Payment methods" text="Orders by checkout option · cancelled excluded">
          <PaymentChart data={payments} />
        </Section>
        <Section icon={Receipt} title="Orders by status" text="All orders">
          <StatusChart data={statuses} />
        </Section>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <Section
          icon={Receipt}
          title="Recent orders"
          text="Latest orders across the shop"
          className="lg:col-span-2"
          action={
            <Link href="/admin/orders" className="shrink-0 pt-1 text-[13px] font-medium text-berry hover:text-ink">
              <span className="sm:hidden">View all</span>
              <span className="hidden sm:inline">View all orders</span>
            </Link>
          }
        >
          {recent.length === 0 ? (
            <SectionEmpty icon={Receipt} title="No orders yet" text="New checkouts show here as soon as a shopper places an order." />
          ) : (
            <RecentOrdersList orders={recent} imageBySlug={imageBySlug} />
          )}
        </Section>

        <Section icon={Tag} title="Promotions" text="Live on the storefront">
          <p className="mb-2 text-[11px] font-medium tracking-[0.12em] text-muted uppercase">Product sales</p>
          <ul className="mb-5 flex flex-col gap-2">
            {activeSales.map((s) => (
              <li key={s.name} className="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-blush-soft px-3 py-2 text-[13px]">
                <span className="min-w-0 truncate text-ink">{s.name}</span>
                <span className="shrink-0 rounded-full bg-mint px-2 py-0.5 text-xs font-medium text-ink">{s.percentOff}% off</span>
              </li>
            ))}
            {activeSales.length === 0 && <li className="text-[13px] text-muted">No sales running.</li>}
          </ul>
          <p className="mb-2 text-[11px] font-medium tracking-[0.12em] text-muted uppercase">Promo codes</p>
          <ul className="flex flex-col divide-y divide-line-soft">
            {promos.map((c) => (
              <li key={c.code} className="flex min-w-0 items-center justify-between gap-3 py-2.5 first:pt-0">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-mono text-[13px] font-medium text-ink">{c.code}</span>
                  <span className="text-xs text-muted">
                    {codeValueLabel(c)}
                    {c.expiresOn ? ` · until ${formatDay(c.expiresOn)}` : ""}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-0.5">
                  <span className="text-[13px] font-medium text-ink">{c.orders} used</span>
                  <span className="text-xs text-muted">{money(c.discount)} off</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href="/admin/promotions" className="mt-4 text-[13px] font-medium text-berry hover:text-ink">
            Manage promo codes
          </Link>
        </Section>
      </div>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
