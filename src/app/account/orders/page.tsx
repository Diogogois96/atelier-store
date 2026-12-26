import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AccountHeader, AccountPageSkeleton } from "@/components/account/account-section";
import { PaymentStatus } from "@/components/checkout/payment-status";
import { ArrowRightIcon } from "@/components/icons";
import { orderReference } from "@/lib/checkout/order-display";
import { getCustomerOrders, type CustomerOrderSummary } from "@/lib/checkout/orders";
import { formatCents, formatDate } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Your orders",
  robots: { index: false, follow: false },
};

export default function AccountOrdersPage() {
  return (
    <Suspense fallback={<AccountPageSkeleton rows={3} />}>
      <AccountOrders />
    </Suspense>
  );
}

async function AccountOrders() {
  const user = await requireUser("/account/orders");
  // Scoped to the signed-in customer in the query itself.
  const orders = await getCustomerOrders(user.id);

  return (
    <>
      <AccountHeader title="Orders" intro="Every order you have placed, newest first." />
      {orders.length === 0 ? (
        <div className="flex flex-col items-start gap-5 border-t border-line pt-8">
          <p className="text-muted">You haven&rsquo;t placed an order yet.</p>
          <Link href="/collections/new-in" className="btn btn-primary">
            Shop new in
          </Link>
        </div>
      ) : (
        <ul className="border-t border-line">
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} />
          ))}
        </ul>
      )}
    </>
  );
}

// One order per row: stacked on small screens, four aligned columns from md. The whole row
// is the link (the reference's ::after covers it), as on the overview tiles.
function OrderRow({ order }: { order: CustomerOrderSummary }) {
  const reference = orderReference(order.id);
  return (
    <li className="group relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 border-b border-line py-5 transition-colors hover:bg-surface md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center md:px-4">
      <div className="flex flex-col gap-1">
        <Link
          href={`/account/orders/${order.id}`}
          className="text-ui after:absolute after:inset-0"
          aria-label={`Order ${reference}, placed ${formatDate(order.createdAt)}`}
        >
          Order {reference}
        </Link>
        <p className="text-caption text-muted">
          <time dateTime={order.createdAt.toISOString()}>{formatDate(order.createdAt)}</time>
          {" · "}
          {order.pieces === 1 ? "1 piece" : `${order.pieces} pieces`}
        </p>
      </div>
      <div className="col-start-1 md:col-start-auto">
        <PaymentStatus status={order.status} />
      </div>
      <p className="col-start-2 row-start-1 text-right text-price md:col-start-auto md:row-start-auto">
        {formatCents(order.totalCents)}
      </p>
      <span
        className="col-start-2 row-start-2 inline-flex items-center justify-end gap-2 text-label tracking-label uppercase md:col-start-auto md:row-start-auto"
        aria-hidden="true"
      >
        View
        <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
      </span>
    </li>
  );
}
