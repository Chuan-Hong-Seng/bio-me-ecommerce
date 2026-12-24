# Bio-me ecommerce

Online store for Bio-me, built with Next.js (App Router), TypeScript and Tailwind CSS.

## Develop

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Accounts and database

Customer accounts use Better Auth with a Neon Postgres database (from the Vercel Marketplace).

```bash
vercel link                # once, to connect this folder to the Vercel project
vercel env pull .env.local # database URL and auth secret
npm run db:migrate         # create or update the tables
```

Set `BETTER_AUTH_URL` in `.env.local` to the local address you use (for example `http://localhost:3002`).

## Admin portal

Staff sign in at `/admin/sign-in` (separate from customer sign-in). Only users with `role = 'admin'` get in.

- **Dashboard**: headline numbers, revenue per day (30 days), orders by status, revenue by product, recent orders. Charts use Recharts.
- **Products** and **Categories**: add and edit the catalogue (`category` and `product` tables, migration `002_catalog.sql`). `npm run db:seed-catalog` copies the current range from `src/lib/products.ts`. The storefront still reads `src/lib/products.ts` until it is switched to the database.
- **Product images**: upload will use AWS S3 (not set up yet). Until then, add images by site path (`/images/...`) or https link. To turn uploads on, set `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and implement the upload in `src/lib/storage.ts`.

Demo data (dummy staff logins, customers and orders, all `@biome.demo`):

```bash
npm run db:seed-demo     # create or reset demo data
npm run db:remove-demo   # delete all demo data
```

Demo admin logins: `owner@biome.demo` and `manager@biome.demo`, password `BioMe-admin-2026`.
Replace these with real staff accounts before launch: create the account, then set `role = 'admin'` on it.

## Google sign-in

"Continue with Google" shows on the sign-in and sign-up pages once both keys are set.

1. Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID (type: Web application).
2. Authorised JavaScript origins:
   - `http://localhost:3002`
   - `https://www.biomewellness.co`
   Authorised redirect URIs:
   - `http://localhost:3002/api/auth/callback/google`
   - `https://www.biomewellness.co/api/auth/callback/google`
   On the OAuth consent screen, add `biomewellness.co` as an authorised domain.
   Production `BETTER_AUTH_URL` must be `https://www.biomewellness.co`.
3. Add the keys (never commit them):
   ```bash
   vercel env add GOOGLE_CLIENT_ID      # production, preview, development
   vercel env add GOOGLE_CLIENT_SECRET
   vercel env pull .env.local --yes
   ```
4. Rebuild. A Google login with the same email as an existing account signs in to that account.

## Colour theme

Sage & Stone (soft green, warm off-white and charcoal). Colours live in `@theme` in `src/app/globals.css`.

## Email verification

Email/password sign-up requires a six-digit verification code. Codes expire after
five minutes and allow three attempts before the customer needs a new code.
After verification, customers sign in with their password.

Set `RESEND_API_KEY` and `EMAIL_FROM` to deliver mail through Resend.
`EMAIL_FROM` must use a sender on your verified domain. Set `SITE_URL` to the
public storefront URL (`https://www.biomewellness.co` in production) and optionally set `EMAIL_SUPPORT_URL` to your support page.
Set `EMAIL_FACEBOOK_URL`, `EMAIL_INSTAGRAM_URL`, and `EMAIL_TIKTOK_URL` to the
official profile URLs. Live email footers display only configured links. The
local `/email-preview` page also shows placeholders for unconfigured profiles.

On localhost in development, the code is always `123456`. Without mail credentials,
the rendered message is saved as an `.eml` file under `.next/email-outbox/`.
With both mail credentials set, it is sent to the sign-up address instead.
Production generates a random code and requires mail credentials.

The files in `emails/` include Verify Email, Reset Password, Order Confirmed and
Order Shipped. Verify Email is connected to account sign-up.
