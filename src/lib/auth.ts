import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import { requireAuthSecret } from "@/lib/auth-secret";

export const auth = betterAuth({
  // Passed explicitly after strict validation (throws at import if weak or missing),
  // so better-auth never falls back to AUTH_SECRET or its public default secret.
  secret: requireAuthSecret(),
  database: drizzleAdapter(db, { provider: "pg" }),
  // Disabled for now. When enabling, keep autoSignIn: false (or requireEmailVerification:
  // true): with better-auth's defaults, sign-up answers 422 USER_ALREADY_EXISTS for a known
  // email but creates an account and session for a new one, revealing who has an account.
  // With autoSignIn off, both cases get the same response with token: null.
  emailAndPassword: {
    enabled: false,
    autoSignIn: false,
  },
  // nextCookies must stay last in the plugins array.
  plugins: [nextCookies()],
});
