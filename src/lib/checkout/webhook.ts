// Stripe webhook handling, apart from the Route Handler so it can be tested with fakes.
// The event only tells us which session to look at: the state is read fresh from Stripe.

import type { SyncResult } from "./sync";

export const HANDLED_EVENTS = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
]);

export type VerifiedEvent = { id: string; type: string; data: { object: { id?: string } } };

export type WebhookDeps = {
  /** Verifies the signature over the raw body; throws if it doesn't match. */
  constructEvent(rawBody: string, signature: string): VerifiedEvent;
  isEventProcessed(eventId: string): Promise<boolean>;
  recordEvent(eventId: string, type: string): Promise<void>;
  sync(sessionId: string, event: { id: string; type: string }): Promise<SyncResult>;
  log?(message: string, error?: unknown): void;
};

export type WebhookResponse = { status: number; body: string; releasedStock?: boolean };

export async function handleStripeWebhook(
  rawBody: string,
  signature: string | null,
  deps: WebhookDeps,
): Promise<WebhookResponse> {
  if (!signature) return { status: 400, body: "Missing Stripe-Signature header" };

  let event: VerifiedEvent;
  try {
    event = deps.constructEvent(rawBody, signature);
  } catch {
    return { status: 400, body: "Invalid signature" };
  }

  if (!HANDLED_EVENTS.has(event.type)) return { status: 200, body: "Ignored" };

  try {
    if (await deps.isEventProcessed(event.id)) return { status: 200, body: "Already processed" };

    const sessionId = event.data.object.id;
    if (!sessionId) return { status: 400, body: "Event has no session" };

    const result = await deps.sync(sessionId, { id: event.id, type: event.type });
    if (result.kind === "order_missing") {
      // Stripe retries non-2xx responses, by which time the order should exist.
      return { status: 500, body: "Order not found yet" };
    }
    // A move records the event in the same statement; anything else is recorded here.
    if (result.kind === "not_ours" || !result.moved) await deps.recordEvent(event.id, event.type);
    return {
      status: 200,
      body: "OK",
      releasedStock: result.kind === "ok" && result.releasedStock,
    };
  } catch (error) {
    deps.log?.(`Webhook ${event.id} (${event.type}) failed`, error);
    return { status: 500, body: "Webhook handler failed" };
  }
}
