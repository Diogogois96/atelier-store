import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  acknowledgePrices,
  applyChange,
  MAX_LINE_QUANTITY,
  MAX_LINES,
  parseCartCookie,
  reconcileCart,
  serializeCart,
} from "./reconcile";
import type { CartItem, CartProduct } from "./types";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const GONE = "33333333-3333-4333-8333-333333333333";

function product(id: string, overrides: Partial<CartProduct> = {}): CartProduct {
  return {
    id,
    slug: `p-${id.slice(0, 4)}`,
    name: `Product ${id.slice(0, 4)}`,
    priceCents: 12_000,
    image: null,
    sizes: [
      { label: "S", available: true },
      { label: "M", available: true },
      { label: "L", available: false },
    ],
    stockQuantity: 5,
    lowStockThreshold: 3,
    ...overrides,
  };
}

const catalogue = (...products: CartProduct[]) => new Map(products.map((p) => [p.id, p]));
const item = (productId: string, size: string, quantity: number, priceCents?: number): CartItem =>
  priceCents === undefined ? { productId, size, quantity } : { productId, size, quantity, priceCents };
/** Quantities only: most tests don't care about the last price seen. */
const noPrices = (items: CartItem[]) => items.map(({ productId, size, quantity }) => ({ productId, size, quantity }));

describe("parseCartCookie", () => {
  it("returns an empty bag for missing, invalid or tampered values", () => {
    assert.deepEqual(parseCartCookie(undefined), []);
    assert.deepEqual(parseCartCookie("not json"), []);
    assert.deepEqual(parseCartCookie('{"p":"x"}'), []);
    assert.deepEqual(
      parseCartCookie(
        JSON.stringify([
          { p: "not-a-uuid", s: "S", q: 1 },
          { p: A, s: "", q: 1 },
          { p: A, s: "S", q: 0 },
          { p: A, s: "S", q: 1.5 },
          { p: A, s: "S", q: "2" },
          null,
        ]),
      ),
      [],
    );
  });

  it("merges duplicates and caps quantities", () => {
    const raw = JSON.stringify([
      { p: A, s: "S", q: 4 },
      { p: A.toUpperCase(), s: "S", q: 9 },
      { p: B, s: "M", q: 999 },
    ]);
    assert.deepEqual(parseCartCookie(raw), [
      item(A, "S", MAX_LINE_QUANTITY),
      item(B, "M", MAX_LINE_QUANTITY),
    ]);
  });

  it("keeps at most MAX_LINES lines", () => {
    const raw = JSON.stringify(
      Array.from({ length: MAX_LINES + 5 }, (_, i) => ({ p: A, s: `S${i}`, q: 1 })),
    );
    assert.equal(parseCartCookie(raw).length, MAX_LINES);
  });

  it("keeps a full bag under the 4 KB browser cookie limit once URI-encoded", () => {
    // Next encodes cookie values with encodeURIComponent; a longer cookie is dropped.
    const full = Array.from({ length: MAX_LINES }, (_, i) =>
      item(A, `${i}`.padEnd(32, "x"), MAX_LINE_QUANTITY, 99_999_999),
    );
    const bytes = "atelier_bag=".length + encodeURIComponent(serializeCart(full)).length;
    assert.ok(bytes < 3800, `cookie is ${bytes} bytes`);
  });

  it("reads the last price seen, ignoring invalid values", () => {
    const raw = JSON.stringify([
      { p: A, s: "S", q: 1, c: 12_000 },
      { p: B, s: "M", q: 1, c: -5 },
      { p: B, s: "L", q: 1, c: "12000" },
    ]);
    assert.deepEqual(parseCartCookie(raw), [item(A, "S", 1, 12_000), item(B, "M", 1), item(B, "L", 1)]);
  });

  it("round-trips through serializeCart", () => {
    const items = [item(A, "S", 2, 12_000), item(B, "M", 1)];
    assert.deepEqual(parseCartCookie(serializeCart(items)), items);
  });
});

describe("reconcileCart", () => {
  it("prices lines from the database and sums the subtotal in cents", () => {
    const { cart } = reconcileCart(
      [item(A, "S", 2), item(B, "M", 1)],
      catalogue(product(A, { priceCents: 12_050 }), product(B, { priceCents: 9_900 })),
    );
    assert.equal(cart.subtotalCents, 2 * 12_050 + 9_900);
    assert.equal(cart.itemCount, 3);
    assert.deepEqual(
      cart.lines.map((l) => [l.lineTotalCents, l.status]),
      [
        [24_100, "ok"],
        [9_900, "ok"],
      ],
    );
  });

  it("drops lines whose product is gone or whose size never existed", () => {
    const { cart, items } = reconcileCart(
      [item(GONE, "S", 1), item(A, "XXL", 1), item(A, "S", 1)],
      catalogue(product(A)),
    );
    assert.equal(cart.lines.length, 1);
    assert.deepEqual(noPrices(items), [item(A, "S", 1)]);
  });

  it("caps all sizes of a product together at its stock, in bag order", () => {
    const { cart, items } = reconcileCart(
      [item(A, "S", 3), item(A, "M", 4)],
      catalogue(product(A, { stockQuantity: 5 })),
    );
    assert.deepEqual(
      cart.lines.map((l) => [l.size, l.quantity, l.maxQuantity, l.status]),
      [
        ["S", 3, 3, "ok"],
        ["M", 2, 2, "limited"],
      ],
    );
    assert.deepEqual(noPrices(items), [item(A, "S", 3), item(A, "M", 2)]);
  });

  it("reports how far each line can still grow", () => {
    const { cart } = reconcileCart([item(A, "S", 1), item(A, "M", 1)], catalogue(product(A)));
    assert.deepEqual(
      cart.lines.map((l) => l.maxQuantity),
      [4, 4],
    );
  });

  it("marks sold-out lines unavailable and leaves them out of the subtotal", () => {
    const { cart, items } = reconcileCart(
      [item(A, "S", 2), item(A, "L", 1), item(B, "M", 1)],
      catalogue(product(A, { stockQuantity: 0 }), product(B)),
    );
    assert.deepEqual(
      cart.lines.map((l) => [l.size, l.quantity, l.status]),
      [
        ["S", 0, "unavailable"],
        ["L", 0, "unavailable"],
        ["M", 1, "ok"],
      ],
    );
    assert.equal(cart.subtotalCents, 12_000);
    assert.deepEqual(noPrices(items), [item(B, "M", 1)]);
  });

  it("describes what it changed, for the visitor", () => {
    const { adjustments } = reconcileCart(
      [item(GONE, "S", 1), item(A, "XXL", 1), item(A, "S", 4), item(B, "S", 1)],
      catalogue(product(A, { stockQuantity: 2 }), product(B, { stockQuantity: 0 })),
    );
    assert.deepEqual(
      adjustments.map((a) => a.kind),
      ["removed", "removed", "lowered", "removed"],
    );
    assert.match(adjustments[2].message, /only 2 available/);
  });

  it("changes nothing and reports nothing for a bag within stock", () => {
    const stored = [item(A, "S", 2, 12_000)];
    const { items, adjustments } = reconcileCart(stored, catalogue(product(A)));
    assert.deepEqual(items, stored);
    assert.deepEqual(adjustments, []);
  });

  it("flags low stock and single-size products", () => {
    const { cart } = reconcileCart(
      [item(A, "S", 1), item(B, "One Size", 1)],
      catalogue(
        product(A, { stockQuantity: 3 }),
        product(B, { stockQuantity: 12, sizes: [{ label: "One Size", available: true }] }),
      ),
    );
    assert.deepEqual(
      cart.lines.map((l) => [l.lowStock, l.singleSize]),
      [
        [3, false],
        [null, true],
      ],
    );
  });
});

describe("price changes", () => {
  it("announces a change against the price last seen, and keeps it until acknowledged", () => {
    const products = catalogue(product(A, { priceCents: 9_900 }), product(B, { priceCents: 5_000 }));
    const { cart, items, adjustments } = reconcileCart(
      [item(A, "S", 1, 12_000), item(B, "M", 1, 4_550)],
      products,
    );
    assert.deepEqual(
      cart.lines.map((l) => [l.priceCents, l.previousPriceCents]),
      [
        [9_900, 12_000],
        [5_000, 4_550],
      ],
    );
    assert.deepEqual(
      adjustments.map((a) => a.message),
      [
        "Product 1111 (S): the price went down from €120 to €99.",
        "Product 2222 (M): the price went up from €45.50 to €50.",
      ],
    );
    // Still the old prices: an unrelated action must not swallow the notice.
    assert.deepEqual(
      items.map((i) => i.priceCents),
      [12_000, 4_550],
    );
    // Once acknowledged, the bag is quiet.
    const seen = acknowledgePrices(items, products);
    assert.deepEqual(reconcileCart(seen, products).adjustments, []);
    assert.equal(cart.subtotalCents, 9_900 + 5_000);
  });

  it("records the current price for lines from older cookies, without a notice", () => {
    const { items, adjustments, cart } = reconcileCart([item(A, "S", 1)], catalogue(product(A)));
    assert.deepEqual(items, [item(A, "S", 1, 12_000)]);
    assert.deepEqual(adjustments, []);
    assert.equal(cart.lines[0].previousPriceCents, null);
  });

  it("does not announce a price change for a sold-out line", () => {
    const { adjustments } = reconcileCart(
      [item(A, "S", 1, 10_000)],
      catalogue(product(A, { stockQuantity: 0 })),
    );
    assert.deepEqual(
      adjustments.map((a) => a.kind),
      ["removed"],
    );
  });

  it("records the current price on the line a change touches", () => {
    const { items } = applyChange(
      [item(A, "S", 1, 10_000), item(B, "M", 1, 10_000)],
      { type: "set", productId: A, size: "S", quantity: 2 },
      product(A),
    );
    assert.deepEqual(items, [item(A, "S", 2, 12_000), item(B, "M", 1, 10_000)]);
  });
});

describe("applyChange", () => {
  it("adds a new line and increments an existing one", () => {
    const p = product(A);
    const first = applyChange([], { type: "add", productId: A, size: "S", quantity: 1 }, p);
    assert.deepEqual(first.items, [item(A, "S", 1, 12_000)]);
    const second = applyChange(first.items, { type: "add", productId: A, size: "S", quantity: 1 }, p);
    assert.deepEqual(second.items, [item(A, "S", 2, 12_000)]);
    assert.deepEqual(second.result, { ok: true, quantity: 2, previous: 1, limited: false, available: 5 });
  });

  it("never exceeds stock across sizes", () => {
    const p = product(A, { stockQuantity: 2 });
    const { items, result } = applyChange(
      [item(A, "S", 1)],
      { type: "set", productId: A, size: "M", quantity: 3 },
      p,
    );
    assert.deepEqual(noPrices(items), [item(A, "S", 1), item(A, "M", 1)]);
    assert.deepEqual(result, { ok: true, quantity: 1, previous: 0, limited: true, available: 1 });
  });

  it("refuses when the other sizes already hold all the stock", () => {
    const start = [item(A, "S", 2)];
    const { items, result } = applyChange(
      start,
      { type: "add", productId: A, size: "M", quantity: 1 },
      product(A, { stockQuantity: 2 }),
    );
    assert.equal(result.ok, false);
    assert.deepEqual(items, start);
  });

  it("caps a line at MAX_LINE_QUANTITY even with more stock", () => {
    const { result } = applyChange(
      [],
      { type: "set", productId: A, size: "S", quantity: 50 },
      product(A, { stockQuantity: 100 }),
    );
    assert.deepEqual(result, {
      ok: true,
      quantity: MAX_LINE_QUANTITY,
      previous: 0,
      limited: true,
      available: MAX_LINE_QUANTITY,
    });
  });

  it("reports an add at the limit as unchanged (previous === quantity)", () => {
    const { result } = applyChange(
      [item(A, "S", 2)],
      { type: "add", productId: A, size: "S", quantity: 1 },
      product(A, { stockQuantity: 2 }),
    );
    assert.deepEqual(result, { ok: true, quantity: 2, previous: 2, limited: true, available: 2 });
  });

  it("refuses sold-out products, unavailable or unknown sizes and missing products", () => {
    const add = (size: string, p: CartProduct | null) =>
      applyChange([], { type: "add", productId: A, size, quantity: 1 }, p).result.ok;
    assert.equal(add("S", product(A, { stockQuantity: 0 })), false);
    assert.equal(add("L", product(A)), false);
    assert.equal(add("XXL", product(A)), false);
    assert.equal(add("S", null), false);
  });

  it("removes a line, also when set to 0", () => {
    const start = [item(A, "S", 2), item(A, "M", 1)];
    assert.deepEqual(
      applyChange(start, { type: "remove", productId: A, size: "S" }, null).items,
      [item(A, "M", 1)],
    );
    assert.deepEqual(
      applyChange(start, { type: "set", productId: A, size: "M", quantity: 0 }, null).items,
      [item(A, "S", 2)],
    );
  });

  it("refuses a new line when the bag is full", () => {
    const full = Array.from({ length: MAX_LINES }, (_, i) => item(B, `S${i}`, 1));
    const { result } = applyChange(full, { type: "add", productId: A, size: "S", quantity: 1 }, product(A));
    assert.equal(result.ok, false);
  });
});
