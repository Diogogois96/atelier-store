import type { OrderStatus } from "@/db/orders";
import { paymentStatus, type PaymentTone } from "@/lib/checkout/order-display";

// Same dot-and-label marker as StockStatus on the product page.
const dot: Record<PaymentTone, string> = {
  success: "bg-success",
  neutral: "bg-subtle",
  danger: "bg-danger",
};

export function PaymentStatus({ status }: { status: OrderStatus }) {
  const { label, tone } = paymentStatus(status);
  return (
    <span className="inline-flex items-center gap-2 text-caption">
      <span className={`size-1.5 shrink-0 rounded-pill ${dot[tone]}`} aria-hidden="true" />
      <span className={tone === "danger" ? "text-danger" : undefined}>{label}</span>
    </span>
  );
}
