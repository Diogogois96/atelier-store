import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { reconcileCart } from "@/lib/cart/reconcile";
import type { CartProduct } from "@/lib/cart/types";

import { absoluteImage, buildLineItems, orderTotal, stockReservations, toOrderLines } from "./line-items";

const coat: CartProduct = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  slug: "wool-coat",
  name: "Wool Coat",
  priceCents: 49_950,
  image: { src: "https://images.example.com/coat.jpg", alt: "" },
  sizes: [
    { label: "S", available: true },
    { label: "M", available: true },
  ],
  stockQuantity: 5,
  lowStockThreshold: 2,
};
const scarf: CartProduct = {
  id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  slug: "scarf",
  name: "Scarf",
  priceCents: 8_000,
  image: { src: "/images/scarf.jpg", alt: "" },
  sizes: [{ label: "One Size", available: true }],
  stockQuantity: 0,
  lowStockThreshold: 2,
};
const products = new Map([
  [coat.id, coat],
  [scarf.id, scarf],
]);

describe("order lines", () => {
  // The cookie's last-seen price (priceCents) is deliberately wrong: it must be ignored.
  const { cart } = reconcileCart(
    [
      { productId: coat.id, size: "S", quantity: 2, priceCents: 1 },
      { productId: coat.id, size: "M", quantity: 1, priceCents: 1 },
      { productId: scarf.id, size: "One Size", quantity: 1, priceCents: 1 },
    ],
    products,
  );
  const lines = toOrderLines(cart.lines);

  it("charges database prices, never the cookie's", () => {
    assert.deepEqual(
      lines.map((l) => l.unitPriceCents),
      [49_950, 49_950],
    );
    assert.equal(orderTotal(lines), 3 * 49_950);
  });

  it("leaves out sold-out lines", () => {
    assert.equal(lines.some((l) => l.productId === scarf.id), false);
  });

  it("reserves stock per product across sizes", () => {
    assert.deepEqual([...stockReservations(lines)], [[coat.id, 3]]);
  });

  it("builds Stripe line items in EUR cents with size in the name", () => {
    const items = buildLineItems(lines, "http://localhost:3000");
    assert.equal(items[0].price_data.currency, "eur");
    assert.equal(items[0].price_data.unit_amount, 49_950);
    assert.equal(items[0].price_data.product_data.name, "Wool Coat — S");
    assert.equal(items[0].quantity, 2);
    assert.deepEqual(items[0].price_data.product_data.images, ["https://images.example.com/coat.jpg"]);
  });
});

describe("absoluteImage", () => {
  it("keeps https only", () => {
    assert.equal(absoluteImage("/images/a.jpg", "http://localhost:3000"), null);
    assert.equal(absoluteImage("/images/a.jpg", "https://shop.example"), "https://shop.example/images/a.jpg");
    assert.equal(absoluteImage(null, "https://shop.example"), null);
  });
});
