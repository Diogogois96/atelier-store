// Stripe webhook endpoint. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`
// and put the printed whsec_ secret in STRIPE_WEBHOOK_SECRET.

import { syncOrderFromStripe } from "@/lib/checkout/fulfil";
import { isEventProcessed, recordEvent } from "@/lib/checkout/orders";
import { handleStripeWebhook, type VerifiedEvent } from "@/lib/checkout/webhook";
import { revalidateStock } from "@/lib/products";
import { getStripe, getWebhookSecret } from "@/lib/stripe";

export async function POST(request: Request) {
  // The signature covers the exact bytes, so read the body as raw text, unparsed.
  const rawBody = await request.text();
  let secret: string;
  try {
    secret = getWebhookSecret();
  } catch (error) {
    console.error(error);
    return new Response("Webhook not configured", { status: 500 });
  }
  const result = await handleStripeWebhook(rawBody, request.headers.get("stripe-signature"), {
    constructEvent: (body, signature) =>
      getStripe().webhooks.constructEvent(body, signature, secret) as unknown as VerifiedEvent,
    isEventProcessed,
    recordEvent,
    sync: (sessionId, event) => syncOrderFromStripe(sessionId, event),
    log: (message, error) => console.error(message, error),
  });
  if (result.releasedStock) revalidateStock();
  return new Response(result.body, { status: result.status });
}
