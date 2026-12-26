import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AccountHeader, AccountPageSkeleton, DetailList } from "@/components/account/account-section";
import { OrderSummary } from "@/components/checkout/order-summary";
import { PaymentStatus } from "@/components/checkout/payment-status";
import { ArrowRightIcon } from "@/components/icons";
import { orderReference } from "@/lib/checkout/order-display";
import { getCustomerOrder } from "@/lib/checkout/orders";
import { formatDate } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

// `params` is passed down unawaited, so the App Shell is shared by every order link.
export default function AccountOrderPage(props: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<AccountPageSkeleton rows={4} />}>
      <AccountOrder params={props.params} />
    </Suspense>
  );
}

async function AccountOrder({ params }: { params: PageProps<"/account/orders/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/account/orders/${id}`);
  // Only the customer who placed the order gets it; anyone else sees the not-found UI,
  // which doesn't reveal whether the order exists.
  const result = await getCustomerOrder(user.id, id);
  if (!result) notFound();
  const { order, items } = result;

  return (
    <>
      <Link
        href="/account/orders"
        className="text-ui mb-6 inline-flex items-center gap-2 text-muted transition-colors hover:text-ink"
      >
        <ArrowRightIcon className="size-4 rotate-180" />
        All orders
      </Link>
      <AccountHeader eyebrow="Orders" title={`Order ${orderReference(order.id)}`} />
      <DetailList
        items={[
          {
            label: "Order date",
            value: <time dateTime={order.createdAt.toISOString()}>{formatDate(order.createdAt)}</time>,
          },
          { label: "Payment", value: <PaymentStatus status={order.status} /> },
          ...(order.paidAt ? [{ label: "Paid on", value: formatDate(order.paidAt) }] : []),
          ...(order.email ? [{ label: "Receipt email", value: order.email }] : []),
        ]}
      />
      <section aria-labelledby="order-items" className="mt-10 max-w-2xl">
        <h2 id="order-items" className="text-eyebrow mb-4 text-muted">
          Items
        </h2>
        <OrderSummary items={items} totalCents={order.totalCents} shipping={order.shipping} />
      </section>
    </>
  );
}
