import Link from "next/link";

import type { Cart } from "@/lib/cart/types";
import { formatCents } from "@/lib/format";

export function CartSummary({ cart }: { cart: Cart }) {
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
        <button type="button" className="btn btn-primary btn-block" disabled aria-describedby="checkout-note">
          Checkout
        </button>
        <p id="checkout-note" className="text-center text-micro text-muted">
          Online checkout is coming soon.
        </p>
        <Link href="/collections/new-in" className="btn btn-secondary btn-block">
          Continue shopping
        </Link>
      </div>
    </section>
  );
}
