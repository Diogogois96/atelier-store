// Server-side Stripe client. The secret key never reaches the browser: this module is
// server-only, and hosted Checkout needs no publishable key.

import "server-only";

import Stripe from "stripe";

let client: Stripe | null = null;

/** Lazily built so pages that never pay (and `next build`) don't need the key. */
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set (put a sk_test_ key in .env).");
  // A live key outside production would take real money from local tests.
  if (process.env.NODE_ENV !== "production" && /^(sk|rk)_live_/.test(key)) {
    throw new Error("Refusing a live Stripe key outside production. Use a test-mode key.");
  }
  client = new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "atelier-store" } });
  return client;
}

/** For webhooks: verifies signatures. */
export function getWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not set.");
  return secret;
}
