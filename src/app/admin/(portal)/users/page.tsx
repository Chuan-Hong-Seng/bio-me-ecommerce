import Link from "next/link";
import { Suspense } from "react";
import { Eye } from "lucide-react";
import { Card, PageHeader, RoleBadge, SignupBadge, TableSkeleton, UserAvatar, ago, money, sgDate, num, row, td, th, thead } from "@/components/admin/admin-ui";
import { Pagination } from "@/components/admin/pagination";
import { UrlTableToolbar } from "@/components/admin/table-toolbar";
import { requireAdmin } from "@/lib/admin-data";
import { searchUsers, userSorts, usersPerPage } from "@/lib/user-data";

export const metadata = { title: "Users" };

type Search = Awaited<PageProps<"/admin/users">["searchParams"]>;
const one = (v: Search[string]) => (typeof v === "string" ? v : undefined);

const action =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-blush-soft";

async function Users({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  await requireAdmin("/admin/users");
  const sp = await searchParams;
  const filters = { q: one(sp.q), role: one(sp.role), method: one(sp.method), orders: one(sp.orders), sort: one(sp.sort), page: Number(one(sp.page)) || 1 };
  const { users, total, admins, matching, page, pageCount, now } = await searchUsers(filters);

  const link = (p: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (k !== "page" && v) next.set(k, String(v));
    if (p > 1) next.set("page", String(p));
    const qs = next.toString();
    return qs ? `/admin/users?${qs}` : "/admin/users";
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-5 py-4 md:px-6">
        <h2 className="flex items-center gap-2 text-[15px] font-medium text-ink">
          All users
          <span className="rounded-full bg-blush-soft px-2 py-0.5 text-[11px] font-medium text-ink-soft tabular-nums">{total}</span>
        </h2>
        <span className="flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2 w-2 rounded-full bg-[#9fd4b4]" />
            {total - admins} customers
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2 w-2 rounded-full bg-berry-deep" />
            {admins} admins
          </span>
        </span>
      </div>
      <UrlTableToolbar
        placeholder="Search name, email or phone"
        filters={[
          { name: "role", label: "Role", options: [{ value: "", label: "Any role" }, { value: "customer", label: "Customers" }, { value: "admin", label: "Admins" }] },
          { name: "method", label: "Sign-up method", options: [{ value: "", label: "Any sign-up" }, { value: "google", label: "Google" }, { value: "email", label: "Email" }] },
          { name: "orders", label: "Orders", options: [{ value: "", label: "Any orders" }, { value: "with", label: "Has ordered" }, { value: "none", label: "No orders yet" }] },
        ]}
        sort={{ name: "sort", label: "Sort by", options: Object.entries(userSorts).map(([value, s]) => ({ value: value === "newest" ? "" : value, label: s.label })) }}
      />
      {users.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13px] text-muted">{total === 0 ? "No users yet." : "No users match these filters."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px]">
            <thead className={thead}>
              <tr>
                <th className={th}>User</th>
                <th className={th}>Role</th>
                <th className={th}>Signed up with</th>
                <th className={`${th} text-right`}>Orders</th>
                <th className={`${th} text-right`}>Spent</th>
                <th className={th}>Joined</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {users.map((u) => (
                <tr key={u.id} className={row}>
                  <td className={td}>
                    <span className="flex items-center gap-3">
                      <UserAvatar name={u.name} email={u.email} image={u.image} />
                      <span className="min-w-0">
                        <Link href={`/admin/users/${u.id}`} className="block truncate font-medium hover:text-berry">
                          {u.name || "No name"}
                        </Link>
                        <span className="block truncate text-xs text-muted">{u.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className={td}>
                    <RoleBadge role={u.role} />
                  </td>
                  <td className={td}>
                    <SignupBadge google={u.google} />
                  </td>
                  <td className={`${td} ${num} text-right`}>
                    {u.orders ? (
                      <span className="inline-flex min-w-7 justify-center rounded-md bg-blush-soft px-1.5 py-0.5 font-medium">{u.orders}</span>
                    ) : (
                      <span className="text-faint">0</span>
                    )}
                  </td>
                  <td className={`${td} ${num} text-right font-medium`}>{u.orders ? money(u.spent) : <span className="font-normal text-faint">—</span>}</td>
                  <td className={td}>
                    <span className="block">{sgDate(u.createdAt)}</span>
                    <span className="block text-xs text-muted">{ago(u.createdAt, now)}</span>
                  </td>
                  <td className={`${td} text-right`}>
                    <Link href={`/admin/users/${u.id}`} aria-label={`View profile of ${u.name || u.email}`} className={action}>
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageCount={pageCount} total={matching} perPage={usersPerPage} link={link} />
    </Card>
  );
}

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <>
      <PageHeader title="Users" text="Everyone with an account: customers and admins." />
      <Suspense fallback={<TableSkeleton />}>
        <Users searchParams={searchParams} />
      </Suspense>
    </>
  );
}
