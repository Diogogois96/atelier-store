// Brings an order up to date with its Checkout Session. Used by the webhook and by the
// success page, so it must be safe to run any number of times, in any order. Pure apart
// from the injected dependencies, so it is unit-tested with fakes.

import type { OrderStatus, OrderShipping } from "@/db/orders";

import { releasesStock, resolveTransition, sessionMismatch, type OrderSnapshot, type SessionSnapshot } from "./status";

export type SessionWithDetails = {
  snapshot: SessionSnapshot;
  details: { email: string | null; shipping: OrderShipping | null; paymentIntentId: string | null };
};

export type SyncDeps = {
  /** Always a fresh read from Stripe, never an event payload. */
  retrieveSession(sessionId: string): Promise<SessionWithDetails>;
  getOrder(orderId: string): Promise<OrderSnapshot | null>;
  applyTransition(input: {
    orderId: string;
    to: OrderStatus;
    details?: SessionWithDetails["details"];
    event?: { id: string; type: string };
  }): Promise<boolean>;
  log?(message: string): void;
};

export type SyncResult =
  /** The session was not created by this store (no order id on it). */
  | { kind: "not_ours" }
  /** Its order isn't in our database (yet): the webhook should be retried. */
  | { kind: "order_missing"; orderId: string }
  | { kind: "ok"; orderId: string; status: OrderStatus; moved: boolean; releasedStock: boolean };

export async function syncOrderWithSession(
  sessionId: string,
  deps: SyncDeps,
  event?: { id: string; type: string },
): Promise<SyncResult> {
  const { snapshot, details } = await deps.retrieveSession(sessionId);
  if (!snapshot.orderId) return { kind: "not_ours" };

  const order = await deps.getOrder(snapshot.orderId);
  if (!order) return { kind: "order_missing", orderId: snapshot.orderId };

  const to = resolveTransition(order, snapshot);
  if (!to || to === order.status) {
    return { kind: "ok", orderId: order.id, status: order.status, moved: false, releasedStock: false };
  }
  if (to === "needs_review") {
    deps.log?.(`Order ${order.id} needs review: ${sessionMismatch(order, snapshot)}`);
  }

  const keepsDetails = to === "paid" || to === "processing" || to === "needs_review";
  const moved = await deps.applyTransition({
    orderId: order.id,
    to,
    details: keepsDetails ? details : undefined,
    event,
  });
  if (moved) return { kind: "ok", orderId: order.id, status: to, moved, releasedStock: releasesStock(to) };

  // Another delivery got there first; report what the order is now.
  const current = await deps.getOrder(order.id);
  return { kind: "ok", orderId: order.id, status: current?.status ?? order.status, moved: false, releasedStock: false };
}
