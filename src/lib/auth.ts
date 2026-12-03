import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getPool } from "./db";

/*
 * Customer accounts (Better Auth). Users, sessions and accounts live in our
 * own Neon Postgres database, next to orders and the wishlist.
 */
export const auth = betterAuth({
  database: getPool(),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  user: {
    // Delivery details kept on the customer's profile.
    additionalFields: {
      phone: { type: "string", required: false },
      address: { type: "string", required: false },
      postalCode: { type: "string", required: false },
    },
  },
  session: {
    // Signed cookie cache: most session reads skip the database.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  plugins: [nextCookies()], // keep last
});

export type Session = typeof auth.$Infer.Session;

/** The signed-in customer for this request, or null. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}
