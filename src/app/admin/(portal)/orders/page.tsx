import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, CreditCard, Package } from "lucide-react";
import { Card, PageHeader, PaymentBadge, StatusBadge, TableSkeleton, UserAvatar, money, num, row, rowNumber, sgDate, table, tableWrap, tbody, td, tdNo, th, thNo, thead } from "@/components/admin/admin-ui";
import { Pagination } from "@/components/admin/pagination";
import { UrlTableToolbar } from "@/components/admin/table-toolbar";
import { requireAdmin } from "@/lib/admin-data";
import { listPaymentMethods, orderRanges, orderSorts, ordersPerPage, searchOrders } from "@/lib/order-data";

export const metadata = { title: "Orders" };

type Search = Awaited<PageProps<"/admin/orders">["searchParams"]>;
const one = (v: Search[string]) => (typeof v === "string" ? v : undefined);

const tabs = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const cell = td;

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  await requireAdmin("/admin/orders");
  const sp = await searchParams;
  const filters = {
    q: one(sp.q),
    status: one(sp.status),
    payment: one(sp.payment),
    paid: one(sp.paid),
    range: one(sp.range),
    sort: one(sp.sort),
    page: Number(one(sp.page)) || 1,
  };
  const [{ orders, counts, tabTotal, matching, matchingValue, page, pageCount }, methods] = await Promise.all([searchOrders(filters), listPaymentMethods()]);

  const href = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, page: undefined, ...changes })) if (v) next.set(k, String(v));
    if (next.get("page") === "1") next.delete("page");
    const qs = next.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  return (
    <Card className="overflow-hidden">
      <nav aria-label="Order status" className="flex gap-1 overflow-x-auto border-b border-line-soft px-3 pt-3">
        {tabs.map((t) => {
          const active = (filters.status ?? "") === t.value;
          const n = t.value ? (counts[t.value] ?? 0) : tabTotal;
          return (
            <Link
              key={t.value}
              href={href({ status: t.value || undefined })}
              aria-current={active ? "page" : undefined}
              scroll={false}
              className={`relative flex shrink-0 items-center gap-2 rounded-t-lg px-3.5 pt-2 pb-3 text-[13px] transition-colors ${
                active ? "font-medium text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${active ? "bg-berry-deep text-white" : t.value === "pending" && n ? "bg-sun/60 text-ink" : "bg-blush-soft text-ink-soft"}`}>
                {n}
              </span>
              {active && <span aria-hidden className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-berry-deep" />}
            </Link>
          );
        })}
      </nav>
      <UrlTableToolbar
        placeholder="Search order no., customer, email or phone"
        filters={[
          { name: "payment", label: "Payment method", options: [{ value: "", label: "Any payment" }, ...methods.map((m) => ({ value: m, label: m }))] },
          { name: "paid", label: "Payment status", options: [{ value: "", label: "Paid or unpaid" }, { value: "paid", label: "Paid" }, { value: "unpaid", label: "Unpaid" }, { value: "refunded", label: "Refunded" }] },
          { name: "range", label: "Date", options: [{ value: "", label: "Any date" }, ...Object.entries(orderRanges).map(([value, r]) => ({ value, label: r.label }))] },
        ]}
        sort={{ name: "sort", label: "Sort by", options: Object.entries(orderSorts).map(([value, s]) => ({ value: value === "newest" ? "" : value, label: s.label })) }}
      />
      {orders.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13px] text-muted">{tabTotal === 0 && !filters.q ? "No orders yet." : "No orders match these filters."}</p>
      ) : (
        <div className={tableWrap}>
          <table className={`${table} min-w-[980px]`}>
            <thead className={thead}>
              <tr>
                <th className={thNo}>No.</th>
                <th className={th}>Order</th>
                <th className={th}>Customer</th>
                <th className={th}>Items</th>
                <th className={th}>Payment</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Total</th>
                <th className={`${th} w-12`}>
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody className={tbody}>
              {orders.map((o, i) => (
                <tr key={o.number} className={`${row} group relative`}>
                  <td className={tdNo}>{rowNumber(page, ordersPerPage, i)}</td>
                  <td className={cell}>
                    {/* The link stretches over the whole row, so any cell opens the order. */}
                    <Link
                      href={`/admin/orders/${o.number}`}
                      className="block text-[13px] font-semibold tracking-[0.01em] text-ink after:absolute after:inset-0 after:content-[''] group-hover:text-berry"
                    >
                      {o.number}
                    </Link>
                    <span className="mt-0.5 block text-xs text-muted">{sgDate(o.createdAt, true)}</span>
                  </td>
                  <td className={cell}>
                    <span className="flex items-center gap-3">
                      <UserAvatar name={o.customer.name} email={o.customer.email} image={o.customer.image} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className="max-w-[170px] truncate font-medium">{o.customer.name || "No name"}</span>
                          {!o.customer.id && <span className="rounded-full bg-blush px-1.5 py-px text-[10px] font-medium text-muted">Guest</span>}
                        </span>
                        <span className="block max-w-[200px] truncate text-xs text-muted">{o.customer.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className={cell}>
                    <span className="flex items-center gap-3">
                      <span className="flex shrink-0 -space-x-3">
                        {o.thumbs.length ? (
                          o.thumbs.map((src, i) => (
                            // eslint-disable-next-line @next/next/no-img-element -- product photos can live on any host
                            <img key={i} src={src} alt="" loading="lazy" className="h-10 w-10 rounded-lg border-2 border-white bg-blush-soft object-cover shadow-sm" />
                          ))
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blush-soft text-faint">
                            <Package className="h-4 w-4" strokeWidth={1.6} aria-hidden />
                          </span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[230px] truncate">{o.firstItem}</span>
                        <span className="block text-xs text-muted">
                          {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className={cell}>
                    <span className="flex flex-col items-start gap-1">
                      <PaymentBadge status={o.paymentStatus} />
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <CreditCard className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                        {o.card ? (
                          <>
                            <span className="capitalize">{o.card.brand}</span> •••• {o.card.last4}
                          </>
                        ) : (
                          o.paymentMethod
                        )}
                      </span>
                    </span>
                  </td>
                  <td className={cell}>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className={`${cell} ${num} text-right text-[14px] font-semibold ${o.status === "cancelled" ? "text-faint line-through" : ""}`}>{money(o.total)}</td>
                  <td className={`${cell} text-right`}>
                    <ChevronRight className="ml-auto h-4 w-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {matching > 0 && (
        <p className="flex items-center gap-2 border-t border-line-soft bg-[#fafaf6] px-6 py-3 text-xs text-muted">
          Order value in this view
          <span className="font-semibold text-ink tabular-nums">{money(matchingValue)}</span>
          <span className="text-faint">· cancelled excluded</span>
        </p>
      )}
      <Pagination page={page} pageCount={pageCount} total={matching} perPage={ordersPerPage} link={(p) => href({ page: p })} />
    </Card>
  );
}

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader title="Orders" text="Confirm payments, pack and ship, and keep shoppers updated." />
      <Suspense fallback={<TableSkeleton />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}
