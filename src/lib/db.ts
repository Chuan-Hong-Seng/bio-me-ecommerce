import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

/*
 * One Postgres pool per server instance (Neon, provisioned through the
 * Vercel Marketplace). Created lazily so `next build` works without env vars.
 */
let pool: Pool | null = null;

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set. Run `vercel env pull .env.local`.");
    pool = new Pool({ connectionString, max: 5 });
    // Closes idle connections before a Vercel Function instance suspends.
    attachDatabasePool(pool);
  }
  return pool;
}
