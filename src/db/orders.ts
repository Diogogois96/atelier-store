// Orders placed through Stripe Checkout, and the Stripe webhook events already handled.
// Kept apart from schema.ts, which `npm run auth:generate` overwrites.

import { relations, sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { products } from "./catalog";
import { user } from "./schema";

/** Keep in sync with the CHECK below and with src/lib/checkout/status.ts. */
export const ORDER_STATUSES = [
  "pending", // stock reserved, Checkout Session open
  "processing", // checkout finished, payment not yet confirmed (delayed payment methods)
  "paid",
  "failed", // delayed payment failed: stock given back
  "expired", // session expired unpaid: stock given back
  "cancelled", // customer left checkout, or the session could not be created: stock given back
  "needs_review", // Stripe's amount or session did not match ours: never marked paid automatically
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Shipping details as Stripe Checkout collected them. */
export type OrderShipping = {
  name: string | null;
  address: {
    line1: string | null;
    line2: string | null;
    postal_code: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
  } | null;
};

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey(),
    // Checkout requires sign-in: every order belongs to a customer. Restrict, so deleting
    // an account can't silently erase its order history.
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    email: text("email"),
    /** Order and payment state; see ORDER_STATUSES. Payment state itself is owned by Stripe. */
    status: text("status").$type<OrderStatus>().notNull().default("pending"),
    /** EUR, in cents, from our database when the order was placed. */
    subtotalCents: integer("subtotal_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    currency: text("currency").notNull().default("eur"),
    stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    shipping: jsonb("shipping").$type<OrderShipping>(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Set once the ordered pieces have been taken out of the buyer's bag. */
    bagClearedAt: timestamp("bag_cleared_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    // Kept current by the set_updated_at trigger (custom migration).
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_user_id_idx").on(t.userId),
    index("orders_status_created_at_idx").on(t.status, t.createdAt),
    check(
      "orders_status_valid",
      sql`${t.status} IN ('pending', 'processing', 'paid', 'failed', 'expired', 'cancelled', 'needs_review')`,
    ),
    check("orders_amounts_nonnegative", sql`${t.subtotalCents} >= 0 AND ${t.totalCents} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    // Null once the product is deleted; the copied name and price keep the order readable.
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    productSlug: text("product_slug").notNull(),
    size: text("size").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalCents: integer("line_total_cents").notNull(),
  },
  (t) => [
    index("order_items_order_id_idx").on(t.orderId),
    check("order_items_quantity_range", sql`${t.quantity} BETWEEN 1 AND 10`),
    check("order_items_amounts_nonnegative", sql`${t.unitPriceCents} >= 0 AND ${t.lineTotalCents} >= 0`),
  ],
);

/** Stripe events already applied, so a redelivered event changes nothing. */
export const stripeEvents = pgTable("stripe_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
