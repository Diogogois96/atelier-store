import Link from "next/link";

import { CheckoutButton } from "@/components/checkout/checkout-button";
import type { Cart } from "@/lib/cart/types";
import { formatCents } from "@/lib/format";

/** `signedIn`: checkout needs an account, so guests get a sign-in link instead. */
export function CartSummary({ cart, signedIn }: { cart: Cart; signedIn: boolean }) {
  const hasUnavailable = cart.lines.some((l) => l.status === "unavailable");
  const items = `${cart.itemCount} ${cart.itemCount === 1 ? "item" : "items"}`;

  return (
    <section aria-labelledby="summary-title" className="flex flex-col gap-6 bg-surface p-6 md:p-8">
      <h2 id="summary-title" className="heading-section">
        Order summary
      </h2>
      <dl className="flex flex-col gap-3 text-caption">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Subtotal ({items})</dt>
          <dd className="text-price" aria-live="polite">
            {formatCents(cart.subtotalCents)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Shipping</dt>
          <dd>Complimentary</dd>
        </div>
      </dl>
      <div className="flex flex-col gap-1 border-t border-line pt-4 text-micro text-muted">
        <p>Import duties and taxes included.</p>
        {hasUnavailable && <p>Sold-out pieces are not included in the subtotal.</p>}
      </div>
      <div className="flex flex-col gap-3">
        {signedIn ? (
          <>
            <CheckoutButton disabled={cart.itemCount === 0} />
            <p className="text-center text-micro text-muted">Secure payment by Stripe.</p>
          </>
        ) : (
          <>
            <Link href="/sign-in?next=/bag" className="btn btn-primary btn-block">
              Sign in to check out
            </Link>
            <p className="text-center text-micro text-muted">
              You need an account to place an order. Your bag is kept when you sign in.
            </p>
          </>
        )}
        <Link href="/collections/new-in" className="btn btn-secondary btn-block">
          Continue shopping
        </Link>
      </div>
    </section>
  );
}
