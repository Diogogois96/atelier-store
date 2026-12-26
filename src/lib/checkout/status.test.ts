import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ORDER_STATUSES, type OrderStatus } from "@/db/orders";

import { canMove, nextOrderStatus, releasesStock, resolveTransition, type OrderSnapshot, type SessionSnapshot } from "./status";

const order: OrderSnapshot = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "pending",
  totalCents: 12_000,
  currency: "eur",
  stripeCheckoutSessionId: "cs_test_a",
};

function session(overrides: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return {
    id: "cs_test_a",
    orderId: order.id,
    status: "complete",
    paymentStatus: "paid",
    paymentIntentStatus: "succeeded",
    paymentIntentId: "pi_1",
    amountTotal: 12_000,
    currency: "eur",
    ...overrides,
  };
}

describe("nextOrderStatus", () => {
  it("open session changes nothing", () => {
    assert.equal(nextOrderStatus(session({ status: "open", paymentStatus: "unpaid", paymentIntentStatus: null })), null);
  });
  it("complete and paid is paid", () => {
    assert.equal(nextOrderStatus(session()), "paid");
  });
  it("complete but unpaid is processing while the payment is pending", () => {
    assert.equal(nextOrderStatus(session({ paymentStatus: "unpaid", paymentIntentStatus: "processing" })), "processing");
    assert.equal(nextOrderStatus(session({ paymentStatus: "unpaid", paymentIntentStatus: "requires_action" })), "processing");
  });
  it("a failed delayed payment is failed", () => {
    assert.equal(nextOrderStatus(session({ paymentStatus: "unpaid", paymentIntentStatus: "requires_payment_method" })), "failed");
    assert.equal(nextOrderStatus(session({ paymentStatus: "unpaid", paymentIntentStatus: "canceled" })), "failed");
  });
  it("expired session is expired", () => {
    assert.equal(nextOrderStatus(session({ status: "expired", paymentStatus: "unpaid", paymentIntentStatus: null })), "expired");
  });
});

describe("transitions", () => {
  it("never move backwards: once paid, nothing older applies", () => {
    for (const to of ORDER_STATUSES) assert.equal(canMove("paid", to), false, `paid -> ${to}`);
  });
  it("processing can still be paid or failed, but not expired", () => {
    assert.equal(canMove("processing", "paid"), true);
    assert.equal(canMove("processing", "failed"), true);
    assert.equal(canMove("processing", "expired"), false);
  });
  it("ended orders stay ended", () => {
    const ended: OrderStatus[] = ["failed", "expired", "cancelled"];
    for (const from of ended) for (const to of ORDER_STATUSES) assert.equal(canMove(from, to), false, `${from} -> ${to}`);
  });
  it("only failed, expired and cancelled give stock back", () => {
    assert.deepEqual(ORDER_STATUSES.filter(releasesStock), ["failed", "expired", "cancelled"]);
  });
});

describe("resolveTransition", () => {
  it("pays a matching session", () => {
    assert.equal(resolveTransition(order, session()), "paid");
  });
  it("sends a different amount to review instead of paid", () => {
    assert.equal(resolveTransition(order, session({ amountTotal: 100 })), "needs_review");
  });
  it("sends another currency, order id or session to review", () => {
    assert.equal(resolveTransition(order, session({ currency: "usd" })), "needs_review");
    assert.equal(resolveTransition(order, session({ orderId: "other" })), "needs_review");
    assert.equal(resolveTransition(order, session({ id: "cs_test_other" })), "needs_review");
  });
  it("still expires a mismatched session (nothing was paid)", () => {
    assert.equal(resolveTransition(order, session({ status: "expired", amountTotal: 1 })), "expired");
  });
});
