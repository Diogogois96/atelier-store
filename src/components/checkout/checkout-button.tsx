"use client";

import { useActionState } from "react";

import { startCheckout, type CheckoutState } from "@/lib/checkout/actions";

const idle: CheckoutState = { status: "idle" };

/** Posts to startCheckout, which re-checks the bag and redirects to Stripe Checkout. */
export function CheckoutButton({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState(startCheckout, idle);

  return (
    <form action={action} className="flex flex-col gap-3">
      <button type="submit" className="btn btn-primary btn-block" disabled={disabled || pending} aria-busy={pending}>
        {pending ? "Preparing checkout…" : "Checkout"}
      </button>
      <div role="status" aria-live="polite">
        {state.status === "error" && (
          <ul className="flex flex-col gap-1 border border-line p-4 text-caption text-muted">
            {state.messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}
