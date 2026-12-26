// Wires the order sync to Stripe and the database, and decides who may see an order.

import "server-only";

import type Stripe from "stripe";

import { getCurrentUser } from "@/lib/session";
import { getStripe } from "@/lib/stripe";

import { applyTransition, getOrder, type OrderRow } from "./orders";
import type { SessionSnapshot } from "./status";
import { syncOrderWithSession, type SessionWithDetails } from "./sync";

export function toSessionWithDetails(session: Stripe.Checkout.Session): SessionWithDetails {
  const pi = session.payment_intent;
  const snapshot: SessionSnapshot = {
    id: session.id,
    orderId: session.client_reference_id,
    status: session.status ?? "open",
    paymentStatus: session.payment_status,
    paymentIntentStatus: pi && typeof pi === "object" ? pi.status : null,
    paymentIntentId: pi ? (typeof pi === "string" ? pi : pi.id) : null,
    amountTotal: session.amount_total,
    currency: session.currency,
  };
  const shipping = session.collected_information?.shipping_details ?? null;
  return {
    snapshot,
    details: {
      email: session.customer_details?.email ?? null,
      shipping: shipping
        ? {
            name: shipping.name ?? null,
            address: shipping.address
              ? {
                  line1: shipping.address.line1 ?? null,
                  line2: shipping.address.line2 ?? null,
                  postal_code: shipping.address.postal_code ?? null,
                  city: shipping.address.city ?? null,
                  state: shipping.address.state ?? null,
                  country: shipping.address.country ?? null,
                }
              : null,
          }
        : null,
      paymentIntentId: snapshot.paymentIntentId,
    },
  };
}

async function retrieveSession(sessionId: string) {
  const session = await getStripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] });
  return toSessionWithDetails(session);
}

/** Reads the session from Stripe and moves the order accordingly. Idempotent. */
export function syncOrderFromStripe(sessionId: string, event?: { id: string; type: string }) {
  return syncOrderWithSession(
    sessionId,
    {
      retrieveSession,
      getOrder,
      applyTransition,
      log: (message) => console.error(message),
    },
    event,
  );
}

/** Only the customer who placed an order may see it; an id in a URL is never enough. */
export async function canViewOrder(order: OrderRow): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.id === order.userId;
}
