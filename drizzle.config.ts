import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Same precedence as Next: .env.local wins over .env (dotenv keeps the first value).
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: ["./src/db/schema.ts", "./src/db/catalog.ts", "./src/db/orders.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Migrations use a direct (unpooled) connection when one is set: DDL and
    // session-level statements can misbehave behind the PgBouncer pooler.
    url: (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL)!,
  },
});
