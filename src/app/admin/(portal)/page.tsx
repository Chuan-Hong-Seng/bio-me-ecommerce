import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle, CalendarClock, Clock, Heart, Package, Plus, Receipt, ShoppingBag, Tag, TrendingUp, Users, Wallet } from "lucide-react";
import { GoalChart, PaymentChart, ProductChart, RevenueChart, StatusChart } from "@/components/admin/charts";
import { Card, StatusBadge, TableSkeleton, money, sgDate, num, row, td, th, thead } from "@/components/admin/admin-ui";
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
import { codeValueLabel, formatDay, sales, todaySG } from "@/lib/promotions";

export const metadata = { title: "Dashboard" };

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

function Section({ title, text, icon: Icon, children, className = "" }: { title: string; text?: string; icon?: React.ElementType; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`flex flex-col p-5 md:p-6 ${className}`}>
      <div className="mb-5 flex items-start gap-3">
        {Icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blush text-berry">
            <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          </span>
        )}
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-medium text-ink">{title}</h2>
          {text && <p className="text-xs text-muted">{text}</p>}
        </div>
      </div>
      {children}
    </Card>
  );
}

function Tile({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: React.ElementType }) {
  return (
    <Card className="flex flex-col gap-3 p-4 md:p-5">
      <span className="flex items-center justify-between">
        <span className="text-xs text-muted">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blush text-berry">
          <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
        </span>
      </span>
      <span className="text-[26px] font-medium leading-none tracking-[-0.02em] text-ink md:text-[30px]">{value}</span>
      <span className="text-xs text-muted">{note}</span>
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
  const activeSales = Object.entries(sales)
    .filter(([, s]) => !s.endsOn || s.endsOn >= today)
    .map(([slug, s]) => ({ ...s, name: products.find((p) => p.slug === slug)?.name ?? slug }));
  const maxSaves = Math.max(...wishlist.map((w) => w.saves), 1);
  const totalSaves = wishlist.reduce((t, w) => t + w.saves, 0);
  const longDate = new Date(`${today}T00:00:00+08:00`).toLocaleDateString("en-SG", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Singapore" });

  const goalSales = salesByGoal(productSales, catalog);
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
      <div className="flex flex-col gap-1">
        <p className="text-xs text-muted">{longDate}</p>
        <h1 className="text-[24px] font-medium tracking-[-0.02em] text-ink md:text-[28px]">Welcome back, {user.name.split(" ")[0]}</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Tile icon={TrendingUp} label={`Revenue · ${CHART_DAYS} days`} value={money(stats.revenue30)} note={`${money(stats.revenue)} all time`} />
        <Tile icon={Receipt} label="Orders" value={stats.orders.toLocaleString()} note={`${stats.pending} waiting to confirm`} />
        <Tile icon={Wallet} label="Average order" value={money(avg)} note="Excludes cancelled orders" />
        <Tile icon={Users} label="Customers" value={stats.customers.toLocaleString()} note={`${stats.newCustomers} new · ${signups.google} via Google`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Section title="Revenue" text={`Per day, last ${CHART_DAYS} days · cancelled orders excluded`} className="lg:col-span-2">
          <RevenueChart data={daily} />
        </Section>
        <Section title="Needs attention" text="From orders, products and promotions">
          {attention.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted">All clear.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line-soft">
              {attention.map((a) => (
                <li key={a.title} className="flex gap-3 py-3 first:pt-0">
                  <a.icon className="mt-0.5 h-4 w-4 shrink-0 text-berry" strokeWidth={1.8} aria-hidden />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[13px] font-medium text-ink">{a.title}</span>
                    <span className="text-xs text-muted">{a.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section icon={ShoppingBag} title="Revenue by product" text={`${products.length} product${products.length === 1 ? "" : "s"} · all time`}>
          {products.length === 0 ? (
            <SectionEmpty icon={Package} title="No products yet" text="Sales for each product show here once you add products." href="/admin/products/new" cta="Add product" />
          ) : productSales.length === 0 ? (
            <SectionEmpty icon={ShoppingBag} title="No sales yet" text="Each product's revenue shows here after its first order." />
          ) : (
            <ProductChart data={productSales} />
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

      <div className="grid gap-4 lg:grid-cols-3">
        <Section icon={Heart} title="Most wishlisted" text={`${totalSaves} saves across all shoppers`}>
          {totalSaves === 0 ? (
            <SectionEmpty icon={Heart} title="Nothing saved yet" text="Products shoppers heart show here, most saved first." />
          ) : (
          <ul className="flex flex-col gap-3.5">
            {wishlist.map((w) => (
              <li key={w.slug} className="flex items-center gap-3">
                <Image src={w.image?.startsWith("/") ? w.image : "/images/brand/logo-card-light.jpg"} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13px] text-ink">{w.name}</span>
                    <span className="shrink-0 text-xs font-medium text-ink">{w.saves}</span>
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-blush">
                    <span className="block h-full rounded-full bg-[#1f8a5c]" style={{ width: `${(w.saves / maxSaves) * 100}%` }} />
                  </span>
                </span>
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

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line-soft px-5 py-4 md:px-6">
            <h2 className="text-[15px] font-medium text-ink">Recent orders</h2>
            <Link href="/admin/orders" className="text-[13px] font-medium text-berry hover:text-ink">
              View all orders →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="px-5 py-10 text-center text-[13px] text-muted">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className={thead}>
                  <tr>
                    <th className={th}>Order</th>
                    <th className={th}>Customer</th>
                    <th className={th}>Date</th>
                    <th className={th}>Payment</th>
                    <th className={th}>Status</th>
                    <th className={`${th} text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {recent.map((o) => (
                    <tr key={o.number} className={row}>
                      <td className={`${td} font-medium`}>
                        <Link href={`/admin/orders/${o.number}`} className="hover:text-berry">
                          {o.number}
                        </Link>
                      </td>
                      <td className={td}>{o.customer.name}</td>
                      <td className={`${td} text-ink-soft`}>{sgDate(o.createdAt)}</td>
                      <td className={`${td} text-ink-soft`}>{o.paymentMethod}</td>
                      <td className={td}>
                        <StatusBadge status={o.status} />
                      </td>
                      <td className={`${td} ${num} text-right font-medium`}>{money(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Section icon={Tag} title="Promotions" text="Live on the storefront">
          <p className="mb-2 text-[11px] font-medium tracking-[0.12em] text-muted uppercase">Product sales</p>
          <ul className="mb-5 flex flex-col gap-2">
            {activeSales.map((s) => (
              <li key={s.name} className="flex items-center justify-between gap-3 text-[13px]">
                <span className="truncate text-ink">{s.name}</span>
                <span className="shrink-0 rounded-full bg-mint px-2 py-0.5 text-xs font-medium text-ink">{s.percentOff}% off</span>
              </li>
            ))}
            {activeSales.length === 0 && <li className="text-[13px] text-muted">No sales running.</li>}
          </ul>
          <p className="mb-2 text-[11px] font-medium tracking-[0.12em] text-muted uppercase">Promo codes</p>
          <ul className="flex flex-col divide-y divide-line-soft">
            {promos.map((c) => (
              <li key={c.code} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                <span className="flex flex-col gap-0.5">
                  <span className="font-mono text-[13px] font-medium text-ink">{c.code}</span>
                  <span className="text-xs text-muted">{codeValueLabel(c)}{c.expiresOn ? ` · until ${formatDay(c.expiresOn)}` : ""}</span>
                </span>
                <span className="flex flex-col items-end gap-0.5">
                  <span className="text-[13px] font-medium text-ink">{c.orders} used</span>
                  <span className="text-xs text-muted">{money(c.discount)} off</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href="/admin/promotions" className="mt-4 text-[13px] font-medium text-berry hover:text-ink">
            Manage promo codes →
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
