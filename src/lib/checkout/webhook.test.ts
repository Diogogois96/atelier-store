// The webhook and order sync with Stripe and the database replaced by in-memory fakes.

import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import type { OrderStatus } from "@/db/orders";

import { canMove, releasesStock, type OrderSnapshot, type SessionSnapshot } from "./status";
import { syncOrderWithSession, type SyncDeps } from "./sync";
import { handleStripeWebhook, type VerifiedEvent, type WebhookDeps } from "./webhook";

const ORDER_ID = "11111111-1111-4111-8111-111111111111";

/** In-memory stand-in for the orders table, stock and Stripe. */
function world() {
  const state = {
    order: {
      id: ORDER_ID,
      status: "pending" as OrderStatus,
      totalCents: 5_000,
      currency: "eur",
      stripeCheckoutSessionId: "cs_test_1",
    } as OrderSnapshot | null,
    stock: 0, // units reserved by this order are already out of stock
    session: {
      id: "cs_test_1",
      orderId: ORDER_ID,
      status: "complete",
      paymentStatus: "paid",
      paymentIntentStatus: "succeeded",
      paymentIntentId: "pi_1",
      amountTotal: 5_000,
      currency: "eur",
    } as SessionSnapshot,
    events: new Set<string>(),
    transitions: [] as OrderStatus[],
  };

  const sync: SyncDeps = {
    retrieveSession: async () => ({
      snapshot: { ...state.session },
      details: { email: "buyer@example.com", shipping: null, paymentIntentId: state.session.paymentIntentId },
    }),
    getOrder: async () => (state.order ? { ...state.order } : null),
    applyTransition: async ({ to, event }) => {
      if (event) state.events.add(event.id);
      if (!state.order || !canMove(state.order.status, to)) return false;
      state.order.status = to;
      state.transitions.push(to);
      if (releasesStock(to)) state.stock += 2;
      return true;
    },
  };

  const deps: WebhookDeps = {
    constructEvent: (body, signature) => {
      if (signature !== "valid") throw new Error("bad signature");
      return JSON.parse(body) as VerifiedEvent;
    },
    isEventProcessed: async (id) => state.events.has(id),
    recordEvent: async (id) => {
      state.events.add(id);
    },
    sync: (sessionId, event) => syncOrderWithSession(sessionId, sync, event),
  };

  return { state, deps, sync };
}

function event(id: string, type: string) {
  return JSON.stringify({ id, type, data: { object: { id: "cs_test_1" } } });
}

describe("Stripe webhook", () => {
  let w: ReturnType<typeof world>;
  beforeEach(() => {
    w = world();
  });

  it("rejects a missing or invalid signature with 400 and changes nothing", async () => {
    assert.equal((await handleStripeWebhook(event("evt_1", "checkout.session.completed"), null, w.deps)).status, 400);
    assert.equal((await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "forged", w.deps)).status, 400);
    assert.equal(w.state.order?.status, "pending");
  });

  it("marks the order paid from the fresh session", async () => {
    const res = await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.equal(res.status, 200);
    assert.equal(w.state.order?.status, "paid");
  });

  it("ignores a duplicate delivery", async () => {
    await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    const res = await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.equal(res.body, "Already processed");
    assert.deepEqual(w.state.transitions, ["paid"]);
  });

  it("an older event after a newer one does not undo it", async () => {
    // async_payment_succeeded arrives first, then the earlier completed (unpaid) event.
    await handleStripeWebhook(event("evt_2", "checkout.session.async_payment_succeeded"), "valid", w.deps);
    w.state.session.paymentStatus = "unpaid";
    w.state.session.paymentIntentStatus = "processing";
    const res = await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.equal(res.status, 200);
    assert.equal(w.state.order?.status, "paid");
    assert.ok(w.state.events.has("evt_1"), "the old event is recorded as handled");
  });

  it("asks Stripe to retry when the order isn't saved yet", async () => {
    const saved = w.state.order;
    w.state.order = null;
    const res = await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.equal(res.status, 500);
    assert.equal(w.state.events.has("evt_1"), false, "not marked processed, so the retry is handled");

    w.state.order = saved;
    const retry = await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.equal(retry.status, 200);
    assert.equal(w.state.order?.status, "paid");
  });

  it("puts a different amount in review, never paid", async () => {
    w.state.session.amountTotal = 1;
    await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.equal(w.state.order?.status, "needs_review");
  });

  it("expiry gives the stock back exactly once", async () => {
    w.state.session.status = "expired";
    w.state.session.paymentStatus = "unpaid";
    w.state.session.paymentIntentStatus = null;
    const res = await handleStripeWebhook(event("evt_1", "checkout.session.expired"), "valid", w.deps);
    assert.equal(res.releasedStock, true);
    await handleStripeWebhook(event("evt_1b", "checkout.session.expired"), "valid", w.deps);
    assert.equal(w.state.order?.status, "expired");
    assert.equal(w.state.stock, 2);
  });

  it("a failed delayed payment fails the order and releases stock", async () => {
    w.state.session.paymentStatus = "unpaid";
    w.state.session.paymentIntentStatus = "processing";
    await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.equal(w.state.order?.status, "processing");
    w.state.session.paymentIntentStatus = "requires_payment_method";
    await handleStripeWebhook(event("evt_2", "checkout.session.async_payment_failed"), "valid", w.deps);
    assert.equal(w.state.order?.status, "failed");
    assert.equal(w.state.stock, 2);
  });

  it("ignores event types it doesn't handle", async () => {
    const res = await handleStripeWebhook(event("evt_1", "customer.created"), "valid", w.deps);
    assert.equal(res.body, "Ignored");
    assert.equal(w.state.order?.status, "pending");
  });

  it("the success page and the webhook together still pay once", async () => {
    await syncOrderWithSession("cs_test_1", w.sync); // success page, before the webhook
    await handleStripeWebhook(event("evt_1", "checkout.session.completed"), "valid", w.deps);
    assert.deepEqual(w.state.transitions, ["paid"]);
  });
});
