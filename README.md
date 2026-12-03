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

## Colour themes

Three unisex themes are available for review (A Sage & Stone, B Charcoal & Sand, C Deep Teal, plus the original pink).
Switch with the picker at the bottom of every page, or open any page with `?theme=a|b|c|original`.
Remove `<ThemePreview />` from `src/app/layout.tsx` once a theme is chosen.
