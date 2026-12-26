import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as catalog from "./catalog";
import * as orderSchema from "./orders";
import * as authSchema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

const sql = neon(process.env.DATABASE_URL);

export const db = drizzle(sql, { schema: { ...authSchema, ...catalog, ...orderSchema } });
