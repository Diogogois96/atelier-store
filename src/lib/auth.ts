import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import { requireAuthSecret } from "@/lib/auth-secret";

export const USER_ROLES = ["customer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

const DAY = 60 * 60 * 24;

export const auth = betterAuth({
  appName: "Atelier Store",
  // Passed explicitly after strict validation (throws at import if weak or missing),
  // so better-auth never falls back to AUTH_SECRET or its public default secret.
  secret: requireAuthSecret(),
  // The Neon HTTP driver has no interactive transactions: keep `transaction` off. Sign-up
  // therefore writes `user` and `account` separately (not atomically).
  database: drizzleAdapter(db, { provider: "pg", transaction: false }),
  emailAndPassword: {
    enabled: true,
    // Keep off (or require email verification): with auto sign-in, sign-up answers 422
    // USER_ALREADY_EXISTS for a known email but creates a session for a new one, revealing
    // who has an account. With it off, both cases get the same response with token: null.
    autoSignIn: false,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      // `input: false`: sign-up and update-user requests can never set it. Only
      // `npm run auth:make-admin` changes it. A CHECK constraint limits it to USER_ROLES.
      role: { type: "string", required: false, defaultValue: "customer", input: false },
    },
  },
  session: {
    expiresIn: 30 * DAY,
    updateAge: DAY,
    // Signed copy of the session in a cookie for 5 minutes, saving a DB read per request.
    // Admin checks bypass it (see requireAdmin in src/lib/session.ts).
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // Applies to requests through /api/auth/* only, not to server-side `auth.api.*` calls:
  // that is why the sign-in and sign-up forms post through the auth client.
  // Stored in Postgres so the limits hold across serverless instances.
  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
    },
  },
  advanced: {
    // Same id type as the catalogue tables, for future foreign keys to user.id.
    database: { generateId: "uuid" },
  },
  // nextCookies must stay last in the plugins array.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
