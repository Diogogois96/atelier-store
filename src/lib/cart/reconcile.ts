// Pure bag logic: parsing the cookie, checking a change against stock, and building the
// bag from database rows. No I/O here, so it is unit-tested (reconcile.test.ts).
//
// Stock is tracked per product, not per size: every line of the same product, whatever
// its size, draws on the same `product_stock.quantity`.

import { formatCents } from "../format";

import type { Cart, CartAdjustment, CartItem, CartLine, CartProduct } from "./types";

/** Per-line quantity cap, whatever the stock. */
export const MAX_LINE_QUANTITY = 10;
/**
 * Keeps the cookie under the 4 KB browsers allow per cookie (Next URI-encodes the JSON,
 * about 125 bytes a line at worst). Above that the browser drops the cookie: the whole
 * bag would be lost. reconcile.test.ts checks the worst case.
 */
export const MAX_LINES = 20;

const MAX_PRICE_CENTS = 100_000_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SIZE_LENGTH = 32;

export function isProductId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function isSizeLabel(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_SIZE_LENGTH;
}

const sameLine = (a: Pick<CartItem, "productId" | "size">, b: Pick<CartItem, "productId" | "size">) =>
  a.productId === b.productId && a.size === b.size;

/**
 * Reads the cookie value defensively: anything malformed is dropped, duplicate lines are
 * merged, quantities are capped and the bag holds at most MAX_LINES lines.
 */
export function parseCartCookie(raw: string | undefined): CartItem[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const items: CartItem[] = [];
  for (const entry of data) {
    if (typeof entry !== "object" || entry === null) continue;
    const { p, s, q, c } = entry as Record<string, unknown>;
    if (!isProductId(p) || !isSizeLabel(s)) continue;
    if (typeof q !== "number" || !Number.isInteger(q) || q < 1) continue;
    // The last price seen is optional (older cookies lack it) and only used for notices.
    const priceCents =
      typeof c === "number" && Number.isInteger(c) && c >= 0 && c <= MAX_PRICE_CENTS ? c : undefined;

    const productId = p.toLowerCase();
    const existing = items.find((i) => sameLine(i, { productId, size: s }));
    if (existing) {
      existing.quantity = Math.min(existing.quantity + q, MAX_LINE_QUANTITY);
    } else if (items.length < MAX_LINES) {
      const item: CartItem = { productId, size: s, quantity: Math.min(q, MAX_LINE_QUANTITY) };
      if (priceCents !== undefined) item.priceCents = priceCents;
      items.push(item);
    }
  }
  return items;
}

export function serializeCart(items: CartItem[]): string {
  return JSON.stringify(
    items.map((i) => ({ p: i.productId, s: i.size, q: i.quantity, c: i.priceCents })),
  );
}

/**
 * Records the current prices as seen: called when the bag page has shown the visitor any
 * price change, so each change is announced once.
 */
export function acknowledgePrices(
  items: CartItem[],
  products: ReadonlyMap<string, CartProduct>,
): CartItem[] {
  return items.map((i) => {
    const product = products.get(i.productId);
    return product ? { ...i, priceCents: product.priceCents } : i;
  });
}

/** Total units in the bag (for the header count; no database needed). */
export function countItems(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

function sizeAvailable(product: CartProduct, size: string) {
  return product.sizes.some((s) => s.label === size && s.available);
}

/**
 * Builds the bag from the cookie items and current database rows. Lines whose product is
 * gone or whose size never existed are dropped; lines with nothing left to sell are shown
 * as unavailable (and cost nothing); the rest are lowered to what stock allows, in bag
 * order. `items` is the corrected bag, to be written back by the next Server Action; it
 * keeps the price each line was last seen at (or records the current one if unknown), so
 * a price change is still announced until acknowledgePrices runs.
 */
export function reconcileCart(
  items: CartItem[],
  products: ReadonlyMap<string, CartProduct>,
): { cart: Cart; items: CartItem[]; adjustments: CartAdjustment[] } {
  const remaining = new Map<string, number>();
  const kept: { item: CartItem; product: CartProduct; quantity: number }[] = [];
  const adjustments: CartAdjustment[] = [];

  for (const item of items) {
    const product = products.get(item.productId);
    if (!product || !product.sizes.some((s) => s.label === item.size)) {
      adjustments.push({
        kind: "removed",
        message: product
          ? `${product.name} is no longer made in size ${item.size} and was removed from your bag.`
          : "A piece that is no longer sold was removed from your bag.",
      });
      continue;
    }

    const left = remaining.get(product.id) ?? product.stockQuantity;
    const allowed = sizeAvailable(product, item.size) ? Math.min(left, MAX_LINE_QUANTITY) : 0;
    const quantity = Math.max(0, Math.min(item.quantity, allowed));
    remaining.set(product.id, left - quantity);
    kept.push({ item, product, quantity });
  }

  const lines: CartLine[] = kept.map(({ item, product, quantity }) => {
    const spare = remaining.get(product.id) ?? 0;
    const status = quantity === 0 ? "unavailable" : quantity < item.quantity ? "limited" : "ok";
    const singleSize = product.sizes.length === 1;
    const label = singleSize ? product.name : `${product.name} (${item.size})`;
    if (status === "unavailable") {
      adjustments.push({ kind: "removed", message: `${label} sold out and was removed from your bag.` });
    } else if (status === "limited") {
      adjustments.push({
        kind: "lowered",
        message: `${label}: only ${quantity} available, so we lowered the quantity from ${item.quantity}.`,
      });
    }
    const seen = item.priceCents;
    const priceChanged = status !== "unavailable" && seen !== undefined && seen !== product.priceCents;
    if (priceChanged) {
      adjustments.push({
        kind: "price",
        message: `${label}: the price went ${product.priceCents < seen ? "down" : "up"} from ${formatCents(seen)} to ${formatCents(product.priceCents)}.`,
      });
    }
    const stock = product.stockQuantity;
    return {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      size: item.size,
      singleSize,
      priceCents: product.priceCents,
      quantity,
      maxQuantity: quantity === 0 ? 0 : Math.min(quantity + spare, MAX_LINE_QUANTITY),
      lineTotalCents: product.priceCents * quantity,
      status,
      lowStock: stock > 0 && stock <= product.lowStockThreshold ? stock : null,
      previousPriceCents: priceChanged ? seen : null,
    };
  });

  return {
    cart: {
      lines,
      subtotalCents: lines.reduce((sum, l) => sum + l.lineTotalCents, 0),
      itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    },
    items: kept.flatMap(({ item, product, quantity }) =>
      quantity > 0
        ? [
            {
              productId: product.id,
              size: item.size,
              quantity,
              priceCents: item.priceCents ?? product.priceCents,
            },
          ]
        : [],
    ),
    adjustments,
  };
}

export type CartChange =
  | { type: "add"; productId: string; size: string; quantity: number }
  | { type: "set"; productId: string; size: string; quantity: number }
  | { type: "remove"; productId: string; size: string };

export type ChangeResult =
  | { ok: true; quantity: number; previous: number; limited: boolean; available: number }
  | { ok: false; error: string };

/**
 * Applies one change to an already reconciled bag. The new quantity of the line is capped
 * so that all sizes of the product together never exceed its stock (nor MAX_LINE_QUANTITY).
 * `available` is how many units this line could hold at most.
 */
export function applyChange(
  items: CartItem[],
  change: CartChange,
  product: CartProduct | null,
): { items: CartItem[]; result: ChangeResult } {
  const others = items.filter((i) => !sameLine(i, change));
  const current = items.find((i) => sameLine(i, change));

  if (change.type === "remove" || (change.type === "set" && change.quantity <= 0)) {
    return {
      items: others,
      result: { ok: true, quantity: 0, previous: current?.quantity ?? 0, limited: false, available: 0 },
    };
  }

  const fail = (error: string) => ({ items, result: { ok: false as const, error } });

  if (!Number.isInteger(change.quantity) || change.quantity < 1) return fail("Invalid quantity.");
  if (!product) return fail("This piece is no longer available.");
  if (!sizeAvailable(product, change.size)) return fail("This size is no longer available.");
  if (!current && items.length >= MAX_LINES) return fail("Your bag is full.");

  const inOtherSizes = others
    .filter((i) => i.productId === product.id)
    .reduce((sum, i) => sum + i.quantity, 0);
  const available = Math.max(0, Math.min(product.stockQuantity - inOtherSizes, MAX_LINE_QUANTITY));
  if (available === 0) {
    return fail(
      inOtherSizes > 0
        ? "All remaining stock of this piece is already in your bag."
        : "This piece is sold out.",
    );
  }

  const wanted = change.type === "add" ? (current?.quantity ?? 0) + change.quantity : change.quantity;
  const quantity = Math.min(wanted, available);
  // The visitor is acting on this line at its current price: record it as seen.
  const line = { productId: product.id, size: change.size, quantity, priceCents: product.priceCents };

  return {
    items: current ? items.map((i) => (sameLine(i, change) ? line : i)) : [...items, line],
    result: { ok: true, quantity, previous: current?.quantity ?? 0, limited: quantity < wanted, available },
  };
}
