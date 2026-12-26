"use server";

// Server Actions for the bag, used with useActionState from forms. Every change is
// checked here against the database: the product must exist, the size must be available
// and all sizes of a product together can't exceed its live stock. Writing the cookie
// makes Next re-render the current route, so the header count and /bag update.

import { getCartProducts } from "@/lib/products";

import { readCartItems, writeCartItems } from "./cart";
import {
  acknowledgePrices,
  applyChange,
  isProductId,
  isSizeLabel,
  MAX_LINE_QUANTITY,
  reconcileCart,
  serializeCart,
  type CartChange,
} from "./reconcile";
import type { BagActionState, CartAdjustment } from "./types";

const FAILED = "Something went wrong. Please try again.";

function readLine(formData: FormData) {
  const productId = formData.get("productId");
  const size = formData.get("size");
  if (!isProductId(productId) || !isSizeLabel(size)) return null;
  return { productId: productId.toLowerCase(), size };
}

async function change(changeToApply: CartChange): Promise<BagActionState> {
  const { productId, size } = changeToApply;
  try {
    const stored = await readCartItems();
    const products = await getCartProducts([...stored.map((i) => i.productId), productId]);
    const { items } = reconcileCart(stored, products);

    const { items: next, result } = applyChange(items, changeToApply, products.get(productId) ?? null);
    // Written even after a refusal: the bag is saved corrected against current stock.
    await writeCartItems(next);

    if (!result.ok) return { status: "error", productId, size, message: result.error };

    // "Add" at the limit changes nothing: say so rather than "Added to bag".
    if (changeToApply.type === "add" && result.quantity === result.previous) {
      return {
        status: "error",
        productId,
        size,
        message:
          result.available >= MAX_LINE_QUANTITY
            ? `You already have the maximum of ${MAX_LINE_QUANTITY} in your bag.`
            : "All remaining stock of this piece is already in your bag.",
      };
    }

    let message: string | undefined;
    if (result.limited) {
      message =
        result.available >= MAX_LINE_QUANTITY
          ? `You can add up to ${MAX_LINE_QUANTITY} of each piece.`
          : `Only ${result.available} available for this piece.`;
    }
    return { status: "success", productId, size, quantity: result.quantity, message };
  } catch (error) {
    // A database outage shouldn't take the page down; the bag cookie is untouched.
    console.error("Bag update failed", error);
    return { status: "error", productId, size, message: FAILED };
  }
}

const invalid: BagActionState = { status: "error", message: FAILED };

/** Adds one unit of a product in a size. */
export async function addToBag(_prev: BagActionState, formData: FormData): Promise<BagActionState> {
  const line = readLine(formData);
  if (!line) return invalid;
  return change({ type: "add", ...line, quantity: 1 });
}

/** Sets a line's quantity; 0 removes it. */
export async function updateBagItem(_prev: BagActionState, formData: FormData): Promise<BagActionState> {
  const line = readLine(formData);
  const quantity = Number(formData.get("quantity"));
  if (!line || !Number.isInteger(quantity) || quantity < 0) return invalid;
  return change({ type: "set", ...line, quantity });
}

export async function removeBagItem(_prev: BagActionState, formData: FormData): Promise<BagActionState> {
  const line = readLine(formData);
  if (!line) return invalid;
  return change({ type: "remove", ...line });
}

/**
 * Saves the bag corrected against current stock and prices (pages can't write cookies,
 * so /bag calls this when its reconciled bag differs from the cookie). Keeps the header
 * count honest and tells the visitor what changed, including price changes, which are
 * then recorded as seen.
 */
export async function syncBag(): Promise<CartAdjustment[]> {
  try {
    const stored = await readCartItems();
    const products = await getCartProducts(stored.map((i) => i.productId));
    const { items, adjustments } = reconcileCart(stored, products);
    const seen = acknowledgePrices(items, products);
    if (serializeCart(seen) === serializeCart(stored)) return [];
    await writeCartItems(seen);
    return adjustments;
  } catch (error) {
    console.error("Bag sync failed", error);
    return [];
  }
}
