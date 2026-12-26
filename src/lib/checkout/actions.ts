"use server";

// Checkout Server Actions. The browser only says "pay for my bag": what is in it, what it
// costs and whether there is stock is all decided here from the database, and whether it
// was paid is only ever read from Stripe.

import { randomUUID } from "node:crypto";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { readCartItems, writeCartItems } from "@/lib/cart/cart";
import { acknowledgePrices, isProductId, reconcileCart } from "@/lib/cart/reconcile";
import type { CartItem } from "@/lib/cart/types";
import { getCartProducts, revalidateStock } from "@/lib/products";
import { getCurrentUser } from "@/lib/session";
import { getStripe } from "@/lib/stripe";

import { canViewOrder, syncOrderFromStripe } from "./fulfil";
import { buildLineItems, orderTotal, SHIPPING_COUNTRIES, toOrderLines } from "./line-items";
import {
  applyTransition,
  attachSession,
  createReservedOrder,
  findStaleOrders,
  getOrder,
  getOrderItems,
  getPendingOrders,
  markBagCleared,
  OutOfStockError,
  type OrderRow,
} from "./orders";

export type CheckoutState = { status: "idle" } | { status: "error"; messages: string[] };

/** Stripe's minimum session lifetime is 30 minutes; a minute more absorbs clock skew. */
const SESSION_LIFETIME_MS = 31 * 60_000;
const FAILED = "We couldn't start checkout. Please try again.";

function baseUrl() {
  const url = process.env.BETTER_AUTH_URL;
  if (!url) throw new Error("BETTER_AUTH_URL is not set (the app's public URL).");
  return url.replace(/\/+$/, "");
}

/**
 * Ends a still-pending order and gives its stock back: expires its Stripe session first so
 * it can no longer be paid. If Stripe refuses (already paid or expired), the order is
 * brought in line with the session instead.
 */
async function cancelPendingOrder(order: OrderRow) {
  if (order.status !== "pending") return;
  if (order.stripeCheckoutSessionId) {
    try {
      await getStripe().checkout.sessions.expire(order.stripeCheckoutSessionId);
    } catch {
      await syncOrderFromStripe(order.stripeCheckoutSessionId);
      return;
    }
  }
  await applyTransition({ orderId: order.id, to: "cancelled" });
}

/** Best effort: frees stock held by orders that should already have ended. */
async function releaseStaleOrders() {
  try {
    const { withoutSession, overdue } = await findStaleOrders();
    await Promise.all([
      ...withoutSession.map((o) => applyTransition({ orderId: o.id, to: "cancelled" })),
      ...overdue.map((o) => syncOrderFromStripe(o.sessionId!)),
    ]);
  } catch (error) {
    console.error("Releasing stale orders failed", error);
  }
}

/** Form action (useActionState); takes no input: the bag cookie is all it needs. */
export async function startCheckout(): Promise<CheckoutState> {
  // Every order belongs to a customer: guests sign in first and come back to the bag.
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/bag");

  let checkoutUrl: string;
  try {
    await releaseStaleOrders();

    // Check the bag again against live stock and current prices.
    const stored = await readCartItems();
    const products = await getCartProducts(stored.map((i) => i.productId));
    const { cart, items, adjustments } = reconcileCart(stored, products);
    if (adjustments.length > 0) {
      // Something changed since the bag was shown: save the corrected bag, charge nothing.
      await writeCartItems(acknowledgePrices(items, products));
      return {
        status: "error",
        messages: [...adjustments.map((a) => a.message), "Please review your bag before checking out."],
      };
    }
    const lines = toOrderLines(cart.lines);
    if (lines.length === 0) return { status: "error", messages: ["Your bag is empty."] };

    // One open checkout per customer: end earlier ones so their stock comes back.
    for (const previous of await getPendingOrders(user.id)) await cancelPendingOrder(previous);

    const orderId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);

    try {
      await createReservedOrder({ orderId, userId: user.id, lines, expiresAt });
    } catch (error) {
      if (!(error instanceof OutOfStockError)) throw error;
      revalidateStock();
      refresh();
      return {
        status: "error",
        messages: ["Some pieces in your bag have just sold out. Please review your bag and try again."],
      };
    }
    revalidateStock();

    const base = baseUrl();
    try {
      const session = await getStripe().checkout.sessions.create(
        {
          mode: "payment",
          ui_mode: "hosted_page",
          line_items: buildLineItems(lines, base),
          currency: "eur",
          client_reference_id: orderId,
          metadata: { order_id: orderId },
          payment_intent_data: { metadata: { order_id: orderId } },
          customer_email: user.email,
          shipping_address_collection: { allowed_countries: [...SHIPPING_COUNTRIES] },
          shipping_options: [
            {
              shipping_rate_data: {
                type: "fixed_amount",
                display_name: "Complimentary shipping",
                fixed_amount: { amount: 0, currency: "eur" },
              },
            },
          ],
          expires_at: Math.floor(expiresAt.getTime() / 1000),
          success_url: `${base}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${base}/checkout/cancelled?order=${orderId}`,
        },
        // Same order, same key: a retried request can never create a second session.
        { idempotencyKey: `checkout-session-${orderId}` },
      );
      if (!session.url || session.amount_total !== orderTotal(lines)) {
        throw new Error(`Unexpected Checkout Session ${session.id} for order ${orderId}`);
      }
      await attachSession(orderId, session.id);
      checkoutUrl = session.url;
    } catch (error) {
      // No usable session: give the stock back now rather than in 30 minutes.
      console.error("Creating the Checkout Session failed", error);
      await applyTransition({ orderId, to: "cancelled" });
      revalidateStock();
      return { status: "error", messages: [FAILED] };
    }
  } catch (error) {
    console.error("Checkout failed", error);
    return { status: "error", messages: [FAILED] };
  }
  // Outside try/catch: redirect works by throwing.
  redirect(checkoutUrl);
}

export type OrderActionResult = { ok: boolean };

/** Called from /checkout/cancelled: ends the visitor's pending order and frees its stock. */
export async function cancelCheckout(orderId: string): Promise<OrderActionResult> {
  try {
    if (!isProductId(orderId)) return { ok: false };
    const order = await getOrder(orderId.toLowerCase());
    if (!order || !(await canViewOrder(order))) return { ok: false };
    await cancelPendingOrder(order);
    revalidateStock();
    return { ok: true };
  } catch (error) {
    console.error("Cancelling checkout failed", error);
    return { ok: false };
  }
}

/** Called from /checkout/success once paid: takes the ordered pieces out of the bag, once. */
export async function clearOrderFromBag(orderId: string): Promise<OrderActionResult> {
  try {
    if (!isProductId(orderId)) return { ok: false };
    const order = await getOrder(orderId.toLowerCase());
    if (!order || !(await canViewOrder(order))) return { ok: false };
    if (!(await markBagCleared(order.id))) return { ok: true };

    const bought = new Map<string, number>();
    for (const item of await getOrderItems(order.id)) {
      if (!item.productId) continue;
      const key = `${item.productId}:${item.size}`;
      bought.set(key, (bought.get(key) ?? 0) + item.quantity);
    }
    const remaining: CartItem[] = [];
    for (const item of await readCartItems()) {
      const quantity = item.quantity - (bought.get(`${item.productId}:${item.size}`) ?? 0);
      if (quantity > 0) remaining.push({ ...item, quantity });
    }
    await writeCartItems(remaining);
    return { ok: true };
  } catch (error) {
    console.error("Clearing the bag after checkout failed", error);
    return { ok: false };
  }
}
