// Database side of checkout: placing an order with its stock reserved, and moving it
// between states. neon-http has no interactive transactions, so every multi-step write is
// either a db.batch (one transaction) or a single SQL statement with data-modifying CTEs.

import "server-only";

import { and, desc, eq, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { productStock } from "@/db/catalog";
import { orderItems, orders, stripeEvents, type OrderShipping, type OrderStatus } from "@/db/orders";

import type { OrderLine } from "./line-items";
import { orderTotal, stockReservations } from "./line-items";
import { CUSTOMER_VISIBLE_STATUSES, isOrderId } from "./order-display";
import { ALLOWED_FROM, releasesStock } from "./status";

export class OutOfStockError extends Error {
  constructor() {
    super("Not enough stock to reserve this order");
  }
}

/** Postgres CHECK violation (product_stock.quantity >= 0), possibly wrapped by the driver. */
function isCheckViolation(error: unknown): boolean {
  for (let e = error as { code?: string; cause?: unknown } | undefined; e; e = e.cause as typeof e) {
    if (e.code === "23514") return true;
  }
  return false;
}

/**
 * Inserts the order and its lines and takes the units out of stock, all or nothing. If
 * any product would go below zero, the CHECK on product_stock rejects the whole batch and
 * this throws OutOfStockError: two buyers can never both get the last unit.
 */
export async function createReservedOrder(input: {
  orderId: string;
  userId: string;
  lines: OrderLine[];
  expiresAt: Date;
}) {
  const total = orderTotal(input.lines);
  const reservations = [...stockReservations(input.lines)];
  try {
    await db.batch([
      db.insert(orders).values({
        id: input.orderId,
        userId: input.userId,
        status: "pending",
        subtotalCents: total,
        totalCents: total, // shipping is free and VAT is included in prices
        currency: "eur",
        expiresAt: input.expiresAt,
      }),
      db.insert(orderItems).values(
        input.lines.map((l) => ({
          orderId: input.orderId,
          productId: l.productId,
          productName: l.productName,
          productSlug: l.productSlug,
          size: l.size,
          unitPriceCents: l.unitPriceCents,
          quantity: l.quantity,
          lineTotalCents: l.lineTotalCents,
        })),
      ),
      ...reservations.map(([productId, quantity]) =>
        db
          .update(productStock)
          .set({ quantity: sql`${productStock.quantity} - ${quantity}` })
          .where(eq(productStock.productId, productId)),
      ),
    ]);
  } catch (error) {
    if (isCheckViolation(error)) throw new OutOfStockError();
    throw error;
  }
}

/** Stores the session id once; never replaces one already stored. */
export async function attachSession(orderId: string, sessionId: string) {
  await db
    .update(orders)
    .set({ stripeCheckoutSessionId: sessionId })
    .where(and(eq(orders.id, orderId), isNull(orders.stripeCheckoutSessionId)));
}

export async function getOrder(orderId: string) {
  const [row] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  return row ?? null;
}

export async function getOrderBySession(sessionId: string) {
  const [row] = await db.select().from(orders).where(eq(orders.stripeCheckoutSessionId, sessionId)).limit(1);
  return row ?? null;
}

/** The customer's orders still waiting for payment (normally at most one). */
export async function getPendingOrders(userId: string) {
  return db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.status, "pending")));
}

export async function getOrderItems(orderId: string) {
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

export type OrderRow = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

/**
 * A customer's order history, newest first, with the number of pieces in each. Scoped to
 * `userId` in the query itself; abandoned checkouts are left out (see order-display.ts).
 */
export async function getCustomerOrders(userId: string) {
  return db
    .select({
      id: orders.id,
      status: orders.status,
      totalCents: orders.totalCents,
      createdAt: orders.createdAt,
      pieces: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
    })
    .from(orders)
    .leftJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(and(eq(orders.userId, userId), inArray(orders.status, [...CUSTOMER_VISIBLE_STATUSES])))
    .groupBy(orders.id)
    .orderBy(desc(orders.createdAt));
}

export type CustomerOrderSummary = Awaited<ReturnType<typeof getCustomerOrders>>[number];

/** One order with its lines, only if it belongs to `userId` and is in their history. */
export async function getCustomerOrder(userId: string, orderId: string) {
  if (!isOrderId(orderId)) return null;
  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.userId, userId),
        inArray(orders.status, [...CUSTOMER_VISIBLE_STATUSES]),
      ),
    )
    .limit(1);
  if (!order) return null;
  return { order, items: await getOrderItems(order.id) };
}

export type TransitionDetails = {
  email?: string | null;
  shipping?: OrderShipping | null;
  paymentIntentId?: string | null;
};

/**
 * Moves an order to `to` only if it is still in a state allowed to move there (compare-
 * and-set), in one statement that also gives stock back when `to` releases it and, for a
 * webhook, records the event as processed. Returns whether the order moved.
 */
export async function applyTransition(input: {
  orderId: string;
  to: OrderStatus;
  details?: TransitionDetails;
  event?: { id: string; type: string };
}): Promise<boolean> {
  const { orderId, to, details = {}, event } = input;
  const from = ALLOWED_FROM[to];
  if (from.length === 0) return false;

  const sets = [sql`status = ${to}`];
  if (details.email !== undefined) sets.push(sql`email = coalesce(${details.email}, email)`);
  if (details.shipping !== undefined) {
    sets.push(sql`shipping = coalesce(${details.shipping ? JSON.stringify(details.shipping) : null}::jsonb, shipping)`);
  }
  if (details.paymentIntentId !== undefined) {
    sets.push(sql`stripe_payment_intent_id = coalesce(${details.paymentIntentId}, stripe_payment_intent_id)`);
  }
  if (to === "paid") sets.push(sql`paid_at = now()`);

  const release = releasesStock(to);
  const result = await db.execute<{ moved: number }>(sql`
    WITH moved AS (
      UPDATE orders SET ${sql.join(sets, sql`, `)}
      WHERE id = ${orderId} AND status IN (${sql.join(
        from.map((s) => sql`${s}`),
        sql`, `,
      )})
      RETURNING id
    ),
    restocked AS (
      UPDATE product_stock s SET quantity = s.quantity + r.qty
      FROM (
        SELECT i.product_id, sum(i.quantity)::int AS qty
        FROM order_items i JOIN moved m ON m.id = i.order_id
        WHERE ${release} AND i.product_id IS NOT NULL
        GROUP BY i.product_id
      ) r
      WHERE s.product_id = r.product_id
      RETURNING s.product_id
    ),
    event AS (
      INSERT INTO stripe_events (id, type)
      SELECT ${event?.id ?? null}::text, ${event?.type ?? ""}
      WHERE ${event?.id ?? null}::text IS NOT NULL
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    )
    SELECT (SELECT count(*) FROM moved)::int AS moved
  `);
  return (result.rows[0]?.moved ?? 0) > 0;
}

export async function isEventProcessed(eventId: string) {
  const [row] = await db
    .select({ id: stripeEvents.id })
    .from(stripeEvents)
    .where(eq(stripeEvents.id, eventId))
    .limit(1);
  return Boolean(row);
}

export async function recordEvent(eventId: string, type: string) {
  await db.insert(stripeEvents).values({ id: eventId, type }).onConflictDoNothing();
}

/**
 * Pending orders that should already have ended: never got a session (crash between
 * steps), or their session expired a while ago and the webhook hasn't arrived.
 */
export async function findStaleOrders(now = new Date()) {
  const noSessionBefore = new Date(now.getTime() - 15 * 60_000);
  const expiredBefore = new Date(now.getTime() - 10 * 60_000);
  const [withoutSession, overdue] = await Promise.all([
    db
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.status, "pending"), isNull(orders.stripeCheckoutSessionId), lt(orders.createdAt, noSessionBefore)))
      .limit(10),
    db
      .select({ id: orders.id, sessionId: orders.stripeCheckoutSessionId })
      .from(orders)
      .where(and(eq(orders.status, "pending"), isNotNull(orders.stripeCheckoutSessionId), lt(orders.expiresAt, expiredBefore)))
      .limit(5),
  ]);
  return { withoutSession, overdue };
}

/** Marks the bag as cleared for this order; true only the first time. */
export async function markBagCleared(orderId: string) {
  const rows = await db
    .update(orders)
    .set({ bagClearedAt: new Date() })
    .where(and(eq(orders.id, orderId), isNull(orders.bagClearedAt), inArray(orders.status, ["paid", "processing"])))
    .returning({ id: orders.id });
  return rows.length > 0;
}
