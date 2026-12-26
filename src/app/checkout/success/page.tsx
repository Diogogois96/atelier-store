import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ClearPaidBag, PendingPaymentWatcher } from "@/components/checkout/order-effects";
import { OrderSummary } from "@/components/checkout/order-summary";
import { canViewOrder, syncOrderFromStripe } from "@/lib/checkout/fulfil";
import { orderReference } from "@/lib/checkout/order-display";
import { getOrderBySession, getOrderItems, type OrderRow } from "@/lib/checkout/orders";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ session_id?: string | string[] }>;

export default function CheckoutSuccessPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="section container-prose flex flex-col items-center gap-5 text-center">
      <Suspense fallback={<p className="text-muted">Confirming your order…</p>}>
        <OrderResult searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const SESSION_ID = /^cs_(test|live)_[A-Za-z0-9]+$/;

async function OrderResult({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).session_id;
  const sessionId = Array.isArray(raw) ? raw[0] : raw;

  let order = sessionId && SESSION_ID.test(sessionId) ? await getOrderBySession(sessionId) : null;
  // The session id identifies the order; only its buyer may see it.
  if (!order || !(await canViewOrder(order))) return <NotFound />;

  // Stripe may send the buyer back before the webhook arrives: read the state ourselves.
  if (order.status === "pending" || order.status === "processing") {
    try {
      await syncOrderFromStripe(order.stripeCheckoutSessionId!);
      order = (await getOrderBySession(order.stripeCheckoutSessionId!)) ?? order;
    } catch (error) {
      console.error("Order sync on the success page failed", error);
    }
  }

  return <OrderStatusView order={order} />;
}

async function OrderStatusView({ order }: { order: OrderRow }) {
  const reference = orderReference(order.id);

  switch (order.status) {
    case "paid":
    case "processing":
      return (
        <>
          <ClearPaidBag orderId={order.id} />
          <p className="text-eyebrow text-muted">Order {reference}</p>
          <h1 className="heading-title">
            {order.status === "paid" ? "Thank you for your order" : "Your payment is processing"}
          </h1>
          <p className="text-muted">
            {order.status === "paid"
              ? "Your payment is confirmed and your order is being prepared."
              : "Your bank is still confirming the payment. Your pieces are reserved in the meantime."}
          </p>
          <PaidOrderSummary order={order} />
          <Link href="/collections/new-in" className="btn btn-primary mt-2">
            Continue shopping
          </Link>
        </>
      );
    case "pending":
      return (
        <>
          <p className="text-eyebrow text-muted">Order {reference}</p>
          <h1 className="heading-title">Confirming your payment</h1>
          <p className="text-muted">This usually takes a few seconds.</p>
          <PendingPaymentWatcher />
        </>
      );
    case "needs_review":
      return (
        <>
          <p className="text-eyebrow text-muted">Order {reference}</p>
          <h1 className="heading-title">We&rsquo;re checking your payment</h1>
          <p className="text-muted">Something about this payment needs a manual check. We&rsquo;ll be in touch.</p>
        </>
      );
    default:
      return (
        <>
          <p className="text-eyebrow text-muted">Order {reference}</p>
          <h1 className="heading-title">Payment not completed</h1>
          <p className="text-muted">You have not been charged. Your bag is still saved.</p>
          <Link href="/bag" className="btn btn-primary mt-2">
            Return to your bag
          </Link>
        </>
      );
  }
}

async function PaidOrderSummary({ order }: { order: OrderRow }) {
  const items = await getOrderItems(order.id);
  return <OrderSummary items={items} totalCents={order.totalCents} shipping={order.shipping} className="mt-4" />;
}

function NotFound() {
  return (
    <>
      <h1 className="heading-title">We couldn&rsquo;t find this order</h1>
      <p className="text-muted">Sign in to the account you placed the order with.</p>
      <Link href="/" className="btn btn-primary mt-2">
        Return to the homepage
      </Link>
    </>
  );
}
