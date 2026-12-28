import { createHash } from "node:crypto";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { emailOTP } from "better-auth/plugins/email-otp";
import { headers } from "next/headers";
import { localVerificationCode, sendPasswordResetEmail, sendVerificationEmail, verificationExpiresIn } from "./email-delivery";
import { getPool } from "./db";

/** Google sign-in is on once both keys are set (see README). */
export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/*
 * Customer accounts (Better Auth). Users, sessions and accounts live in our
 * own Neon Postgres database, next to orders and the wishlist.
 */
export const auth = betterAuth({
  database: getPool(),
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: ["http://localhost:3002", "https://www.biomewellness.co", "https://biomewellness.co", "https://staging.biomewellness.co"],
  disabledPaths: ["/sign-in/email-otp", "/email-otp/request-password-reset", "/forget-password/email-otp", "/email-otp/reset-password"],
  rateLimit: { enabled: true },
  emailVerification: { sendOnSignUp: true, sendOnSignIn: true },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    // Customers only. Staff reset their password with the store owner, not by email.
    async sendResetPassword({ user, url, token }) {
      if ((user as { role?: string | null }).role === "admin") {
        await getPool().query(`DELETE FROM verification WHERE identifier = $1`, [`reset-password:${token}`]);
        return;
      }
      await sendPasswordResetEmail({ email: user.email, resetUrl: url, firstName: user.name });
    },
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          prompt: "select_account",
        },
      }
    : {},
  account: {
    // A Google login with the same (Google-verified) email joins the existing account.
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },
  user: {
    // Delivery details kept on the customer's profile.
    additionalFields: {
      phone: { type: "string", required: false },
      address: { type: "string", required: false },
      postalCode: { type: "string", required: false },
      unit: { type: "string", required: false },
      city: { type: "string", required: false },
      country: { type: "string", required: false },
    },
  },
  session: {
    // Signed cookie cache: most session reads skip the database.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // Adds user.role ("user" by default, "admin" for store staff) and admin APIs.
  plugins: [
    admin(),
    emailOTP({
      overrideDefaultEmailVerification: true,
      otpLength: 6,
      expiresIn: verificationExpiresIn,
      allowedAttempts: 3,
      disableSignUp: true,
      storeOTP: localVerificationCode ? {
        // Local test codes must never verify through the production endpoint.
        hash: async (code) => createHash("sha256").update(`biome-local-otp:${code}`).digest("hex"),
      } : "hashed",
      ...(localVerificationCode ? { generateOTP: () => "123456" } : {}),
      async sendVerificationOTP({ email, otp, type }, context) {
        if (type !== "email-verification") return;
        const user = await context?.context.internalAdapter.findUserByEmail(email);
        await sendVerificationEmail({ email, code: otp, firstName: user?.user.name });
      },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;

/** The signed-in customer for this request, or null. */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** True when this session belongs to store staff. */
export const isAdmin = (session: Session | null) => session?.user.role === "admin";
