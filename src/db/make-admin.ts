// Promotes a user to admin, or back to customer. The only way to change a role: the
// `role` field is `input: false`, so no sign-up or update request can set it.
//
//   npm run auth:make-admin -- someone@example.com            # → admin
//   npm run auth:make-admin -- someone@example.com --demote   # → customer
//
// Reads .env.local, then .env. Refused on the production branch unless `--force`.
// Takes effect on the next admin request: requireAdmin skips the session cookie cache.

import { eq } from "drizzle-orm";

import { db } from "./index";
import { user } from "./schema";

const args = process.argv.slice(2);
const demote = args.includes("--demote");
const force = args.includes("--force");
const email = args.find((a) => !a.startsWith("--"))?.trim().toLowerCase();

async function main() {
  if (!email) {
    throw new Error("Usage: npm run auth:make-admin -- <email> [--demote] [--force]");
  }
  if (process.env.NEON_BRANCH === "production" && !force) {
    throw new Error(
      'Refusing to change roles on the "production" branch. Add --force if you mean it.',
    );
  }

  const role = demote ? "customer" : "admin";
  const [updated] = await db
    .update(user)
    .set({ role })
    .where(eq(user.email, email))
    .returning({ email: user.email, role: user.role });

  if (!updated) throw new Error(`No user with email ${email}.`);
  console.log(`${updated.email} is now ${updated.role}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
