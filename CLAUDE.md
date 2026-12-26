# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Atelier Store: an eCommerce storefront. The catalogue (products, categories, stock) lives in Postgres; the bag (cart) lives in a cookie; there are no orders, payments or variants yet.

Stack: Next.js 16 (App Router, Turbopack, `src/` dir, `@/*` → `src/*`), React 19, TypeScript, Tailwind CSS v4, Better Auth, Drizzle ORM, Postgres on Neon.

Next.js 16 differs from older versions (for example, `middleware` is now `proxy`). Check `node_modules/next/dist/docs/` before using Next APIs, as AGENTS.md says.

## Commands

```bash
npm run dev            # dev server (Turbopack)
npm run build          # production build (needs DATABASE_URL set; see below)
npm run lint           # ESLint
npm test               # unit tests (node:test via tsx)
npx tsc --noEmit       # type-check

npm run auth:generate  # Better Auth CLI (`auth`, pinned to the better-auth version) rewrites src/db/schema.ts
npm run auth:make-admin -- <email> [--demote]  # set a user's role (refused on production without --force)
npm run db:seed        # insert missing sample catalogue rows (never overwrites)
npm run db:seed -- --reset   # overwrite seeded rows with seed values (refused on production without --force)
npm run db:generate    # drizzle-kit: create SQL migrations in drizzle/
npm run db:migrate     # apply migrations (uses DATABASE_URL_UNPOOLED when set)
npm run db:push        # push schema straight to the DB (no migration files)
npm run db:studio      # Drizzle Studio
```

npm test runs `node:test` unit tests (`src/**/*.test.ts`) through tsx; there is no other test framework.

## Environment

The repo is linked to Neon project `silent-salad-18020197` (`neon.ts`, `.neon`). `neon init` / `neon checkout <branch>` write the branch's `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH` and `NEON_BRANCH_ID` into `.env`. `.env` points at the long-lived **`dev`** branch; `production` is the default branch, so don't run migrations or `--reset` seeds there casually. Other branches made with `neon checkout <name> --create` expire after 7 days (policy in `neon.ts`).

Also required: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (see `.env.example`). Generate the secret with `openssl rand -base64 32`; never hand-write it. `src/lib/auth-secret.ts` rejects missing, default, placeholder, short (< 32 chars) and visibly low-entropy secrets (also every entry of `BETTER_AUTH_SECRETS`), and `src/lib/auth.ts` throws at import, so the auth route and `next build` fail closed. better-auth itself only warns about weak secrets. The heuristics can't catch every guessable value (e.g. a long passphrase), so generation is the real control. Put personal overrides in `.env.local`, which wins over `.env` everywhere: Next, `drizzle.config.ts` (dotenv) and `db:seed` (`tsx --env-file-if-exists`). Both files are gitignored; only `.env.example` is tracked and must hold placeholders only.

`src/db/index.ts` throws at import time if `DATABASE_URL` is missing. The auth route and the product pages import the DB, and `generateStaticParams` for `/products/[slug]` queries it, so `next build` needs a migrated, seeded database: with no products, `generateStaticParams` throws a clear error (Cache Components rejects an empty param list). CI and deploys need `DATABASE_URL` too.

## Architecture

- `src/db/index.ts` exports `db`: Drizzle over the Neon HTTP driver (`drizzle-orm/neon-http`), with both schema files attached for relational queries. Being HTTP-based, it has no interactive transactions; use `db.batch([...])` for atomic multi-statement writes.
- Three schema files, all listed in `drizzle.config.ts` and `src/db/index.ts`: `src/db/schema.ts` is owned by `auth:generate` (it overwrites the file), `src/db/catalog.ts` holds the catalogue tables (`categories`, `products`, `product_stock`, `collections`, `collection_products` with relations) and `src/db/orders.ts` the checkout tables (`orders`, `order_items`, `stripe_events`; `orders.user_id` is NOT NULL with `ON DELETE RESTRICT`, so every order belongs to a customer and deleting an account with orders fails). Order state is the explicit `orders.status` (CHECK-listed in `ORDER_STATUSES`), Stripe ids are `stripe_checkout_session_id` (unique) and `stripe_payment_intent_id`, prices are copied into `order_items`. Put app tables in `catalog.ts` or `orders.ts`, never in `schema.ts`.
- Schema changes go through versioned migrations: `db:generate`, review the SQL in `drizzle/`, then `db:migrate`. Don't use `db:push` for shared databases. SQL that Drizzle can't express (triggers, functions) goes in a custom migration: `npx drizzle-kit generate --custom --name <name>`. `updated_at` on `products` and `product_stock` is set by the `set_updated_at` trigger (`drizzle/0001_updated_at_triggers.sql`), not by app code.
- Catalogue model: prices are integer cents (`price_cents`, EUR); stock is one `product_stock` row per product, and the in/low/out status is derived from `quantity` vs `low_stock_threshold` (not stored); `images`/`sizes` are jsonb display lists (sizes are not stock-tracked, but they are reconciled with stock when read: no stock shows every size unavailable, and no available size means sold out).
- `collections` + `collection_products` hold curated collections (Women, Men, Gifts…), many-to-many with products; `/collections/<slug>` serves a collection or, failing that, a category, so their slugs must not clash (`db:seed` checks).
- `src/lib/products.ts` is the only place pages read the catalogue (required caching since `cacheComponents` is on). Product rows are `"use cache"` with `cacheTag("products")` + `cacheLife("hours")`; stock levels are a separate `"use cache"` read with `cacheTag("stock")` + `cacheLife("minutes")`, and the exported getters merge them into the `Product` type in `src/lib/product-types.ts` (price in euros). After a write, call `revalidateCatalog()` or `revalidateStock()` from that file (Server Actions / Route Handlers only). Direct DB edits (Studio, console, seed) show up within the cache lifetimes: about a minute for stock, an hour for product details.
- Unknown product slugs render the not-found UI with `noindex` but HTTP 200, because Cache Components streams the shell first. A real 404 would need a slug check in `proxy.ts`.
- `src/db/seed.ts` + `src/db/seed-data.ts` hold the sample catalogue. `src/lib/sample-data.ts` is editorial content only (nav, hero, collections, footer).
- `src/lib/auth.ts` is the server-side Better Auth instance (`drizzleAdapter(db, { provider: "pg", transaction: false })`: neon-http has no transactions, so sign-up writes `user` and `account` separately). It passes `secret: requireAuthSecret()` explicitly, so better-auth never falls back to `AUTH_SECRET` or its public default. Email/password only (no reset, verification, social or 2FA yet). Keep `autoSignIn: false` (or `requireEmailVerification: true` with an email sender), otherwise sign-up reveals whether an email already has an account. Sessions last 30 days with a 5-minute cookie cache; ids are `uuid`. `nextCookies()` must stay the **last** plugin so that server actions can set cookies.
- Roles: `user.role` (`customer` | `admin`) is an `additionalFields` entry with `input: false`; only `auth:make-admin` changes it. Its NOT NULL + CHECK live in the custom migration `drizzle/0004_user_role_check.sql` (keep in sync with `USER_ROLES`), because `auth:generate` rewrites `schema.ts`.
- Rate limiting (`storage: "database"`, table `rate_limit`) only runs for HTTP requests to `/api/auth/*`, not for server-side `auth.api.*` calls. So sign-in and sign-up post through `authClient` (`src/components/auth/`); don't move them to Server Actions that call `auth.api` without adding a limit.
- `src/lib/session.ts` (`server-only`) is the only place that reads sessions: `getCurrentUser()`, `requireUser(next)`, `requireAdmin()` (bypasses the cookie cache, so role changes count at once; non-admins get the not-found UI) and `safeNext()` for post-sign-in redirects. Call them in a component inside `<Suspense>` (Cache Components), and call `requireAdmin()` in **every** admin page, Server Action and Route Handler, never only in a layout. Pages using the cookie cache (e.g. `/account`) can show a stale role for up to 5 minutes.
- `src/proxy.ts` is an optimistic check only (session cookie present?) for `/account/*` and `/admin/*`; it never touches the DB and is not the real protection.
- Pages: `/sign-in` (honours `?next=`), `/sign-up`, `/account` and `/account/details`, `/admin`.
- `src/lib/auth-client.ts` is the React client (`better-auth/react`, with `inferAdditionalFields` for `role`). The header account menu (`src/components/layout/account-menu.tsx`) reads the session on the client with `useSession()`, so pages keep a static shell. Sign out with `SignOutButton`: `authClient.signOut()` then a full page load of `/`. Not a Server Action or a client navigation: both leave `useSession()` showing the old user for a moment.
- Bag (cart): an httpOnly cookie `atelier_bag` holding only `{p: productId, s: size, q: quantity}` lines, no DB table, same for guests and signed-in users. Prices, sizes and stock always come from the DB, so a tampered cookie is harmless. Rules live in pure functions in `src/lib/cart/reconcile.ts` (tested by `npm test`): all sizes of a product together never exceed `product_stock.quantity`, max 10 per line and 20 lines (the URI-encoded cookie must stay under the 4 KB browser limit, or the browser drops the whole bag; a test checks it), subtotal in integer cents. `src/lib/cart/actions.ts` (Server Actions: add/update/remove) re-checks every change against **live** stock via `getCartProducts()` in `src/lib/products.ts` (stock uncached, product rows cached). `/bag` reconciles on read (lowers quantities, marks sold-out lines unavailable); pages can't write cookies, so when the result differs from the cookie `BagSync` calls the `syncBag` action to save it and shows what changed. Each line also stores the price last seen (`c`), only to announce price changes once (`syncBag` then records the current price); prices shown and summed always come from the DB. Prices render with `formatCents`/`formatPrice` in `src/lib/format.ts` (cents shown only when not whole euros). The header count (`src/components/cart/bag-link.tsx`) reads only the cookie, so it can be higher than the bag until `/bag` is visited or the bag changes. Stock is not reserved: checkout must decrement it atomically.
- `src/app/api/auth/[...all]/route.ts` mounts Better Auth's handler for all `/api/auth/*` requests.
