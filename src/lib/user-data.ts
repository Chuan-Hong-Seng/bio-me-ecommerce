/*
 * Shop users (customers and admins) for the admin portal. Server-only.
 * Callers must check the admin role first (see requireAdmin).
 */
import { getPool } from "./db";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: "admin" | "customer";
  phone: string | null;
  google: boolean;
  orders: number;
  spent: number;
  lastOrder: string | null;
  createdAt: string;
};

export type UserFilters = { q?: string; role?: string; method?: string; orders?: string; sort?: string; page?: number };

export const userSorts: Record<string, { label: string; sql: string }> = {
  newest: { label: "Newest first", sql: "created_at DESC, id" },
  oldest: { label: "Oldest first", sql: "created_at, id" },
  name: { label: "Name A–Z", sql: "lower(name), id" },
  spent: { label: "Most spent", sql: "spent DESC, created_at DESC" },
  orders: { label: "Most orders", sql: "orders DESC, created_at DESC" },
};

export const usersPerPage = 10;

/** Every user with sign-up method and order totals; cancelled orders don't count as spend. */
const baseSql = `
  SELECT u.id, u.name, u.email, u.image, u.phone, u."createdAt" AS created_at,
         CASE WHEN u.role = 'admin' THEN 'admin' ELSE 'customer' END AS role,
         EXISTS (SELECT 1 FROM account a WHERE a."userId" = u.id AND a."providerId" = 'google') AS google,
         COALESCE(o.orders, 0) AS orders, COALESCE(o.spent, 0)::float AS spent, o.last_order
    FROM "user" u
    LEFT JOIN (SELECT user_id, count(*)::int AS orders,
                      sum(total) FILTER (WHERE status <> 'cancelled') AS spent,
                      max(created_at) AS last_order
                 FROM customer_order GROUP BY user_id) o ON o.user_id = u.id`;

const toUser = (r: Record<string, unknown>): UserRow => ({
  id: String(r.id),
  name: (r.name as string) || "",
  email: r.email as string,
  image: (r.image as string) ?? null,
  role: r.role as UserRow["role"],
  phone: (r.phone as string) ?? null,
  google: Boolean(r.google),
  orders: Number(r.orders),
  spent: Number(r.spent),
  lastOrder: r.last_order ? new Date(r.last_order as string).toISOString() : null,
  createdAt: new Date(r.created_at as string).toISOString(),
});

/** One page of users matching the list filters, plus header counts, in one round trip. */
export async function searchUsers(f: UserFilters) {
  const where: string[] = [];
  const args: unknown[] = [];
  const arg = (v: unknown) => {
    args.push(v);
    return `$${args.length}`;
  };

  const q = f.q?.trim();
  if (q) {
    const like = arg(`%${q.replace(/[\\%_]/g, "\\$&")}%`);
    where.push(`(name ILIKE ${like} OR email ILIKE ${like} OR phone ILIKE ${like})`);
  }
  if (f.role === "admin" || f.role === "customer") where.push(`role = ${arg(f.role)}`);
  if (f.method === "google") where.push("google");
  if (f.method === "email") where.push("NOT google");
  if (f.orders === "with") where.push("orders > 0");
  if (f.orders === "none") where.push("orders = 0");

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const order = (userSorts[f.sort ?? ""] ?? userSorts.newest).sql;

  const run = async (page: number) => {
    const { rows } = await getPool().query(
      `WITH base AS (${baseSql}),
            matched AS (SELECT *, row_number() OVER (ORDER BY ${order}) AS rn FROM base ${whereSql})
       SELECT (SELECT count(*)::int FROM base) AS all,
              (SELECT count(*)::int FROM base WHERE role = 'admin') AS admins,
              (SELECT count(*)::int FROM matched) AS matching,
              (SELECT coalesce(json_agg(m ORDER BY m.rn), '[]') FROM matched m
                WHERE m.rn > ${(page - 1) * usersPerPage} AND m.rn <= ${page * usersPerPage}) AS rows`,
      args,
    );
    return rows[0] as { all: number; admins: number; matching: number; rows: Record<string, unknown>[] };
  };

  let page = Math.max(1, f.page ?? 1);
  let result = await run(page);
  const pageCount = Math.max(1, Math.ceil(result.matching / usersPerPage));
  if (page > pageCount) {
    page = pageCount;
    result = await run(page);
  }
  return { users: result.rows.map(toUser), total: result.all, admins: result.admins, matching: result.matching, page, pageCount, now: Date.now() };
}

export type UserProfile = UserRow & {
  emailVerified: boolean;
  address: string | null;
  postalCode: string | null;
  banned: boolean;
  lastActive: string | null;
  activeSessions: number;
  wishlist: { slug: string; name: string; image: string | null; addedAt: string }[];
};

/** One user's profile with sessions and wishlist, or null if there is no such user. */
export async function getUserProfile(id: string): Promise<UserProfile | null> {
  const { rows } = await getPool().query(
    `WITH base AS (${baseSql} WHERE u.id = $1)
     SELECT b.*, u."emailVerified" AS email_verified, u.address, u."postalCode" AS postal_code, COALESCE(u.banned, false) AS banned,
            (SELECT max(s."updatedAt") FROM session s WHERE s."userId" = u.id) AS last_active,
            (SELECT count(*)::int FROM session s WHERE s."userId" = u.id AND s."expiresAt" > now()) AS active_sessions,
            (SELECT coalesce(json_agg(json_build_object('slug', w.product_slug, 'name', coalesce(p.name, w.product_slug),
                                                        'image', p.images->>0, 'addedAt', w.created_at) ORDER BY w.created_at DESC), '[]')
               FROM wishlist_item w LEFT JOIN product p ON p.slug = w.product_slug
              WHERE w.user_id = u.id) AS wishlist
       FROM base b JOIN "user" u ON u.id = b.id`,
    [id],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    ...toUser(r),
    emailVerified: Boolean(r.email_verified),
    address: r.address ?? null,
    postalCode: r.postal_code ?? null,
    banned: Boolean(r.banned),
    lastActive: r.last_active ? new Date(r.last_active).toISOString() : null,
    activeSessions: r.active_sessions,
    wishlist: r.wishlist,
  };
}
