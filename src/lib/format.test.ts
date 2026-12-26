import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatCents, formatDate, formatPrice } from "./format";

describe("formatCents / formatPrice", () => {
  it("shows whole euros without decimals", () => {
    assert.equal(formatCents(240_000), "€2,400");
    assert.equal(formatPrice(2400), "€2,400");
  });

  it("keeps cents instead of rounding them away", () => {
    assert.equal(formatCents(1_999), "€19.99");
    assert.equal(formatCents(1_250), "€12.50");
    assert.equal(formatPrice(19.99), "€19.99");
    assert.equal(formatCents(5), "€0.05");
  });

  it("is safe with floating-point euro amounts", () => {
    assert.equal(formatPrice(0.1 + 0.2), "€0.30");
    assert.equal(formatPrice(1999 / 100), "€19.99");
  });
});

describe("formatDate", () => {
  it("formats in the shop's time zone (Lisbon), not the server's", () => {
    assert.equal(formatDate(new Date("2026-12-26T10:00:00Z")), "26 December 2026");
    // 23:30 UTC on 30 June is already 1 July in Lisbon (UTC+1 in summer).
    assert.equal(formatDate(new Date("2026-06-30T23:30:00Z")), "1 July 2026");
  });
});
