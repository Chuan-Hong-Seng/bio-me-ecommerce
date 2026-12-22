import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, ChevronLeft, Heart, ImageOff, Mail, MapPin, Phone, Receipt, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { Card, RoleBadge, SignupBadge, StatusBadge, UserAvatar, money, sgDate, num, row, table, tableWrap, tbody, td, tdNo, th, thNo, thead } from "@/components/admin/admin-ui";
import { listOrdersForUser, requireAdmin } from "@/lib/admin-data";
import { getUserProfile } from "@/lib/user-data";

function Section({ title, icon: Icon, children, className = "" }: { title: string; icon: React.ElementType; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`p-5 md:p-6 ${className}`}>
      <h2 className="mb-4 flex items-center gap-2.5 text-[15px] font-medium text-ink">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blush text-berry">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
        </span>
        {title}
      </h2>
      {children}
    </Card>
  );
}

function Tile({ label, value, icon: Icon }: { label: string; value: string; icon: React.ElementType }) {
  return (
    <Card className="flex items-center gap-3.5 p-4 md:p-5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-berry">
        <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-muted">{label}</span>
        <span className="block truncate text-xl font-medium tracking-[-0.01em] text-ink">{value}</span>
      </span>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-xs text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-[13px] break-words text-ink">{children}</dd>
    </div>
  );
}

const none = <span className="text-muted">Not given</span>;

/** Admin or customer profile. Sends the viewer to the matching list if the role does not match. */
export async function AccountProfile({ id, expect }: { id: string; expect: "admin" | "customer" }) {
  await requireAdmin(expect === "customer" ? `/admin/customers/${id}` : `/admin/users/${id}`);
  const [u, orders] = await Promise.all([getUserProfile(id), listOrdersForUser(id)]);
  if (!u) notFound();
  if (u.role !== expect) redirect(u.role === "customer" ? `/admin/customers/${id}` : `/admin/users/${id}`);

  const counted = orders.filter((o) => o.status !== "cancelled");
  const average = counted.length ? u.spent / counted.length : 0;
  const backHref = expect === "customer" ? "/admin/customers" : "/admin/users";
  const backLabel = expect === "customer" ? "Customers" : "Users";

  return (
    <>
      <Link href={backHref} className="-mb-2 inline-flex w-fit items-center gap-1 text-xs text-muted hover:text-ink">
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        {backLabel}
      </Link>
      <Card className="flex flex-wrap items-center gap-5 p-5 md:p-6">
        <UserAvatar name={u.name} email={u.email} image={u.image} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-medium tracking-[-0.01em] text-ink md:text-[22px]">{u.name || "No name"}</h1>
            <RoleBadge role={u.role} />
            {u.banned && <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-medium text-danger">Banned</span>}
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" aria-hidden />
              {u.email}
              {u.emailVerified && <BadgeCheck className="h-3.5 w-3.5 text-success" aria-label="Email verified" />}
            </span>
            <span>Joined {sgDate(u.createdAt)}</span>
          </p>
        </div>
        <a href={`mailto:${u.email}`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-[13px] text-ink transition-colors hover:border-ink">
          <Mail className="h-4 w-4" strokeWidth={1.8} aria-hidden />
          Send email
        </a>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Orders" value={String(u.orders)} icon={ShoppingBag} />
        <Tile label="Total spent" value={money(u.spent)} icon={Wallet} />
        <Tile label="Average order" value={counted.length ? money(average) : "—"} icon={TrendingUp} />
        <Tile label="Wishlist" value={String(u.wishlist.length)} icon={Heart} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="overflow-hidden">
            <h2 className="flex items-center gap-2.5 border-b border-line-soft px-5 py-4 text-[15px] font-medium text-ink md:px-6">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blush text-berry">
                <Receipt className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
              </span>
              Order history
            </h2>
            {orders.length === 0 ? (
              <p className="px-5 py-10 text-center text-[13px] text-muted">No orders yet.</p>
            ) : (
              <div className={tableWrap}>
                <table className={`${table} min-w-[620px]`}>
                  <thead className={thead}>
                    <tr>
                      <th className={thNo}>No.</th>
                      <th className={th}>Order</th>
                      <th className={th}>Items</th>
                      <th className={th}>Payment</th>
                      <th className={th}>Status</th>
                      <th className={`${th} text-right`}>Total</th>
                    </tr>
                  </thead>
                  <tbody className={tbody}>
                    {orders.map((o, i) => (
                      <tr key={o.number} className={row}>
                        <td className={tdNo}>{i + 1}</td>
                        <td className={td}>
                          <Link href={`/admin/orders/${o.number}`} className="block font-medium hover:text-berry">
                            {o.number}
                          </Link>
                          <span className="block text-xs text-muted">{sgDate(o.createdAt, true)}</span>
                        </td>
                        <td className={`${td} max-w-[220px]`}>
                          {o.items.map((i) => (
                            <span key={i.slug} className="block truncate text-xs text-ink-soft">
                              {i.quantity} × {i.name}
                            </span>
                          ))}
                        </td>
                        <td className={`${td} text-ink-soft`}>
                          {o.paymentMethod}
                          {o.promoCode && <span className="block text-xs text-muted">Code {o.promoCode}</span>}
                        </td>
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

          <Section title="Wishlist" icon={Heart}>
            {u.wishlist.length === 0 ? (
              <p className="text-[13px] text-muted">Nothing saved yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {u.wishlist.map((w) => (
                  <li key={w.slug} className="flex items-center gap-3 rounded-xl border border-line-soft p-2.5">
                    {w.image?.startsWith("/") ? (
                      <Image src={w.image} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blush text-faint">
                        <ImageOff className="h-4 w-4" aria-hidden />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">{w.name}</span>
                      <span className="block text-xs text-muted">Saved {sgDate(w.addedAt)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Contact" icon={Phone}>
            <dl className="divide-y divide-line-soft">
              <Row label="Email">{u.email}</Row>
              <Row label="Phone">{u.phone || none}</Row>
              <Row label="Address">
                {u.address ? (
                  <span className="inline-flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden />
                    {u.address}
                  </span>
                ) : (
                  none
                )}
              </Row>
              <Row label="Postal code">{u.postalCode || none}</Row>
            </dl>
          </Section>

          <Section title="Account" icon={BadgeCheck}>
            <dl className="divide-y divide-line-soft">
              <Row label="Signed up with">
                <SignupBadge google={u.google} />
              </Row>
              <Row label="Email verified">{u.emailVerified ? "Yes" : "No"}</Row>
              <Row label="Joined">{sgDate(u.createdAt, true)}</Row>
              <Row label="Last active">{u.lastActive ? sgDate(u.lastActive, true) : <span className="text-muted">Never signed in</span>}</Row>
              <Row label="Signed in on">
                {u.activeSessions} {u.activeSessions === 1 ? "device" : "devices"}
              </Row>
              <Row label="Last order">{u.lastOrder ? sgDate(u.lastOrder) : <span className="text-muted">—</span>}</Row>
              <Row label="User ID">
                <span className="font-mono text-[11px] text-ink-soft">{u.id}</span>
              </Row>
            </dl>
          </Section>
        </div>
      </div>
    </>
  );
}
