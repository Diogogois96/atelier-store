import type { Product } from "@/lib/product-types";

const dot = {
  in_stock: "bg-success",
  low_stock: "bg-sale",
  out_of_stock: "bg-subtle",
} as const;

export function stockLabel({ status, quantity }: Product["stock"]) {
  if (status === "out_of_stock") return "Sold out";
  if (status === "low_stock") return quantity ? `Only ${quantity} left` : "Low stock";
  return "In stock";
}

export function StockStatus({ stock }: { stock: Product["stock"] }) {
  return (
    <p className="flex items-center gap-2 text-caption">
      <span className={`size-1.5 rounded-pill ${dot[stock.status]}`} aria-hidden="true" />
      <span className={stock.status === "low_stock" ? "text-sale" : undefined}>
        {stockLabel(stock)}
      </span>
    </p>
  );
}
