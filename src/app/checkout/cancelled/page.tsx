import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CancelPendingCheckout } from "@/components/checkout/order-effects";

export const metadata: Metadata = {
  title: "Checkout cancelled",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ order?: string | string[] }>;

// Stripe sends the buyer here when they leave checkout. The Server Action behind
// CancelPendingCheckout checks they own the order before expiring its session.
export default function CheckoutCancelledPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="section container-prose flex flex-col items-center gap-5 text-center">
      <Suspense fallback={null}>
        <Cancel searchParams={searchParams} />
      </Suspense>
      <p className="text-eyebrow text-muted">Checkout cancelled</p>
      <h1 className="heading-title">You have not been charged</h1>
      <p className="text-muted">Your bag is saved, so you can check out whenever you are ready.</p>
      <Link href="/bag" className="btn btn-primary mt-2">
        Return to your bag
      </Link>
    </div>
  );
}

async function Cancel({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).order;
  const orderId = Array.isArray(raw) ? raw[0] : raw;
  return orderId ? <CancelPendingCheckout orderId={orderId} /> : null;
}
