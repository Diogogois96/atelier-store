// The bag lives in an httpOnly cookie holding only product ids, sizes and quantities.
// Prices, sizes and stock always come from the database, so a tampered cookie can at
// most ask for something the server then refuses or corrects.
//
// Reading cookies is request-time data: call getCart / readCartItems from a component
// inside <Suspense>, or from a Server Action. Only Server Actions can write.

import "server-only";

import { cookies } from "next/headers";

import { getCartProducts } from "@/lib/products";

import { acknowledgePrices, parseCartCookie, reconcileCart, serializeCart } from "./reconcile";
import type { CartItem } from "./types";

const CART_COOKIE = "atelier_bag";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function readCartItems(): Promise<CartItem[]> {
  return parseCartCookie((await cookies()).get(CART_COOKIE)?.value);
}

/** Server Actions only. An empty bag deletes the cookie. */
export async function writeCartItems(items: CartItem[]) {
  const store = await cookies();
  if (items.length === 0) {
    store.delete(CART_COOKIE);
    return;
  }
  store.set(CART_COOKIE, serializeCart(items), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

/**
 * The bag checked against current products and live stock. `needsSync`: the cookie
 * holds more than stock allows, gone products or prices that changed since last seen, so
 * the caller should have a Server Action save the corrected bag (see syncBag).
 */
export async function getCart() {
  const stored = await readCartItems();
  const products = await getCartProducts(stored.map((i) => i.productId));
  const { cart, items } = reconcileCart(stored, products);
  const seen = acknowledgePrices(items, products);
  return { cart, needsSync: serializeCart(seen) !== serializeCart(stored) };
}
