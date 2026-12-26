import type { OrderShipping } from "@/db/orders";
import { formatCents } from "@/lib/format";

type OrderSummaryProps = {
  items: {
    id: string;
    productName: string;
    size: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
  totalCents: number;
  shipping?: OrderShipping | null;
  className?: string;
};

/** The pieces of an order with their prices copied at checkout, and its total. */
export function OrderSummary({ items, totalCents, shipping, className = "" }: OrderSummaryProps) {
  const address = shipping?.address;
  return (
    <div className={`flex w-full flex-col gap-4 border-t border-line pt-6 text-left ${className}`}>
      <ul className="flex flex-col gap-2 text-caption">
        {items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4">
            <span>
              {item.productName} · {item.size} × {item.quantity}
              {/* Unit price only when it differs from the line total. */}
              {item.quantity > 1 && (
                <span className="block text-muted">{formatCents(item.unitPriceCents)} each</span>
              )}
            </span>
            <span className="text-price">{formatCents(item.lineTotalCents)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-4 border-t border-line pt-4 text-ui">
        <span>Total</span>
        <span className="text-price">{formatCents(totalCents)}</span>
      </p>
      {address && (
        <p className="text-caption text-muted">
          Shipping to {shipping?.name},{" "}
          {[address.line1, address.postal_code, address.city, address.country].filter(Boolean).join(", ")}
        </p>
      )}
    </div>
  );
}
