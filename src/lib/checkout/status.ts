// Pure rules for order state. The Checkout Session (and its PaymentIntent) owns payment
// state; these functions only map Stripe's state onto ours and say which moves are allowed.

import type { OrderStatus } from "@/db/orders";

/** The parts of a Checkout Session that decide an order's state, read fresh from Stripe. */
export type SessionSnapshot = {
  id: string;
  /** Our order id, set as client_reference_id when the session was created. */
  orderId: string | null;
  status: "open" | "complete" | "expired" | (string & {});
  paymentStatus: "paid" | "unpaid" | "no_payment_required" | (string & {});
  /** Status of the session's PaymentIntent, when it has one. */
  paymentIntentStatus: string | null;
  paymentIntentId: string | null;
  amountTotal: number | null;
  currency: string | null;
};

/** What our order holds, to check the session against. */
export type OrderSnapshot = {
  id: string;
  status: OrderStatus;
  totalCents: number;
  currency: string;
  stripeCheckoutSessionId: string | null;
};

/**
 * The state a session puts an order in, or null while the customer is still on the
 * checkout page (nothing to change).
 */
export function nextOrderStatus(session: SessionSnapshot): OrderStatus | null {
  if (session.status === "expired") return "expired";
  if (session.status !== "complete") return null;
  if (session.paymentStatus === "paid" || session.paymentStatus === "no_payment_required") return "paid";
  // Complete but unpaid: a delayed payment method. Its PaymentIntent says how it went.
  switch (session.paymentIntentStatus) {
    case "succeeded":
      return "paid";
    case "requires_payment_method":
    case "canceled":
      return "failed";
    default:
      return "processing";
  }
}

/**
 * States an order may move to each state from. Moves only go forward, so an old or
 * repeated event can never undo a newer state (applied as a compare-and-set).
 */
export const ALLOWED_FROM: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: [],
  processing: ["pending"],
  paid: ["pending", "processing"],
  failed: ["pending", "processing"],
  expired: ["pending"],
  cancelled: ["pending"],
  needs_review: ["pending", "processing"],
};

/** Moving to these gives the reserved stock back. */
export function releasesStock(status: OrderStatus): boolean {
  return status === "failed" || status === "expired" || status === "cancelled";
}

export function canMove(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_FROM[to].includes(from);
}

/**
 * Why a session can't be trusted for this order, or null if it matches. Checked before
 * an order is marked paid or processing.
 */
export function sessionMismatch(order: OrderSnapshot, session: SessionSnapshot): string | null {
  if (session.orderId !== order.id) return "client_reference_id does not match the order";
  if (order.stripeCheckoutSessionId && order.stripeCheckoutSessionId !== session.id) {
    return "a different Checkout Session is stored for this order";
  }
  if (session.amountTotal !== order.totalCents) {
    return `amount ${session.amountTotal} does not match order total ${order.totalCents}`;
  }
  if ((session.currency ?? "").toLowerCase() !== order.currency) {
    return `currency ${session.currency} does not match ${order.currency}`;
  }
  return null;
}

/** Final status for an order given a fresh session: mismatches go to review, never paid. */
export function resolveTransition(order: OrderSnapshot, session: SessionSnapshot): OrderStatus | null {
  const next = nextOrderStatus(session);
  if (!next) return null;
  if ((next === "paid" || next === "processing") && sessionMismatch(order, session)) return "needs_review";
  return next;
}
