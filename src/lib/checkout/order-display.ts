// How orders are presented to the customer who placed them (account order history).
// Pure, so the rules are covered by `npm test`.

import type { OrderStatus } from "@/db/orders";

/**
 * Orders a customer sees in their history. Cancelled and expired orders are checkouts that
 * were left or timed out without a charge: to the customer they were never placed.
 */
export const CUSTOMER_VISIBLE_STATUSES = [
  "pending",
  "processing",
  "paid",
  "failed",
  "needs_review",
] as const satisfies readonly OrderStatus[];

export function isVisibleToCustomer(status: OrderStatus): boolean {
  return (CUSTOMER_VISIBLE_STATUSES as readonly OrderStatus[]).includes(status);
}

export type PaymentTone = "success" | "neutral" | "danger";

/** Payment status as the customer reads it, and the tone of its marker. */
export function paymentStatus(status: OrderStatus): { label: string; tone: PaymentTone } {
  switch (status) {
    case "paid":
      return { label: "Paid", tone: "success" };
    case "processing":
      return { label: "Payment processing", tone: "neutral" };
    case "pending":
      return { label: "Awaiting payment", tone: "neutral" };
    case "needs_review":
      return { label: "Under review", tone: "neutral" };
    case "failed":
      return { label: "Payment failed", tone: "danger" };
    case "expired":
    case "cancelled":
      return { label: "Not completed", tone: "neutral" };
  }
}

/** Short reference shown to customers: the first 8 characters of the order id. */
export function orderReference(orderId: string) {
  return orderId.slice(0, 8).toUpperCase();
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Order ids are uuids; anything else never reaches the database (it would fail the cast). */
export function isOrderId(value: string) {
  return UUID.test(value);
}
