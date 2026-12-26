import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ORDER_STATUSES } from "@/db/orders";

import { isOrderId, isVisibleToCustomer, orderReference, paymentStatus } from "./order-display";

describe("order display", () => {
  it("abandoned checkouts are hidden from the customer's history", () => {
    assert.equal(isVisibleToCustomer("cancelled"), false);
    assert.equal(isVisibleToCustomer("expired"), false);
    for (const status of ["pending", "processing", "paid", "failed", "needs_review"] as const) {
      assert.equal(isVisibleToCustomer(status), true, status);
    }
  });

  it("every order status has a customer-facing label", () => {
    for (const status of ORDER_STATUSES) {
      assert.ok(paymentStatus(status).label, status);
    }
    assert.deepEqual(paymentStatus("paid"), { label: "Paid", tone: "success" });
    assert.equal(paymentStatus("failed").tone, "danger");
  });

  it("order reference is the uppercased start of the id", () => {
    assert.equal(orderReference("1a2b3c4d-0000-4000-8000-000000000000"), "1A2B3C4D");
  });

  it("only uuids are accepted as order ids", () => {
    assert.equal(isOrderId("1a2b3c4d-0000-4000-8000-000000000000"), true);
    assert.equal(isOrderId("not-an-id"), false);
    assert.equal(isOrderId("1a2b3c4d-0000-4000-8000-000000000000' OR 1=1"), false);
  });
});
