// Shapes of the shopping bag. Types only, so client components can import them.

import type { ProductImage, ProductSize } from "@/lib/product-types";

/**
 * One entry of the bag cookie: what the visitor wants. `priceCents` is only the price
 * they last saw, kept to tell them when it changes; what they pay always comes from the DB.
 */
export type CartItem = { productId: string; size: string; quantity: number; priceCents?: number };

/** What the bag needs to know about a product, read from the database. */
export type CartProduct = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  image: ProductImage | null;
  sizes: ProductSize[];
  /** Units that can be sold across all sizes: 0 when no size is available. */
  stockQuantity: number;
  /** At or below this, the product shows as low stock ("Only N left"). */
  lowStockThreshold: number;
};

export type CartLineStatus = "ok" | "limited" | "unavailable";

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  image: ProductImage | null;
  size: string;
  /** The product comes in one size only ("One Size"): no need to show the size. */
  singleSize: boolean;
  priceCents: number;
  quantity: number;
  /** Highest quantity this line can be set to, given stock and the other sizes in the bag. */
  maxQuantity: number;
  lineTotalCents: number;
  /** "limited": the quantity was lowered to what is in stock; "unavailable": nothing left. */
  status: CartLineStatus;
  /** Units of the product left in stock when it is low (all sizes), otherwise null. */
  lowStock: number | null;
  /** The price the visitor last saw, when it differs from the current one; else null. */
  previousPriceCents: number | null;
};

export type Cart = { lines: CartLine[]; subtotalCents: number; itemCount: number };

/** What reconciling changed in a stored bag, in words for the visitor. */
export type CartAdjustment = { kind: "removed" | "lowered" | "price"; message: string };

/** Returned by the bag Server Actions, for useActionState. */
export type BagActionState =
  | { status: "idle" }
  | { status: "success"; productId: string; size: string; quantity: number; message?: string }
  | { status: "error"; productId?: string; size?: string; message: string };
