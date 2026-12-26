// Pure: turns a reconciled bag (prices and stock from our database) into order rows,
// Stripe line items and per-product stock reservations. Nothing here reads the cookie's
// last-seen price: what is charged is always the database price.

import type { CartLine } from "@/lib/cart/types";

/** Shipping countries: Portugal and the rest of the EU. */
export const SHIPPING_COUNTRIES = [
  "PT", "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GR", "HR",
  "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "RO", "SE", "SI", "SK",
] as const;

export type OrderLine = {
  productId: string;
  productName: string;
  productSlug: string;
  size: string;
  singleSize: boolean;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  imageSrc: string | null;
};

/** Lines that can be bought: sold-out lines (quantity 0) are left out. */
export function toOrderLines(lines: CartLine[]): OrderLine[] {
  return lines
    .filter((l) => l.status !== "unavailable" && l.quantity > 0)
    .map((l) => ({
      productId: l.productId,
      productName: l.name,
      productSlug: l.slug,
      size: l.size,
      singleSize: l.singleSize,
      unitPriceCents: l.priceCents,
      quantity: l.quantity,
      lineTotalCents: l.priceCents * l.quantity,
      imageSrc: l.image?.src ?? null,
    }));
}

export function orderTotal(lines: OrderLine[]): number {
  return lines.reduce((sum, l) => sum + l.lineTotalCents, 0);
}

/** Units to reserve per product: all sizes of a product share one stock row. */
export function stockReservations(lines: OrderLine[]): Map<string, number> {
  const byProduct = new Map<string, number>();
  for (const l of lines) byProduct.set(l.productId, (byProduct.get(l.productId) ?? 0) + l.quantity);
  return byProduct;
}

/** Stripe only shows https images it can fetch; relative or http URLs are left out. */
export function absoluteImage(src: string | null, baseUrl: string): string | null {
  if (!src) return null;
  try {
    const url = new URL(src, baseUrl);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Checkout Session line items with inline prices (no Stripe Products or Prices). */
export function buildLineItems(lines: OrderLine[], baseUrl: string) {
  return lines.map((l) => {
    const image = absoluteImage(l.imageSrc, baseUrl);
    return {
      quantity: l.quantity,
      price_data: {
        currency: "eur",
        unit_amount: l.unitPriceCents,
        product_data: {
          name: l.singleSize ? l.productName : `${l.productName} — ${l.size}`,
          ...(image ? { images: [image] } : {}),
          metadata: { product_id: l.productId, size: l.size },
        },
      },
    };
  });
}
