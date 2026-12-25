// Shapes the storefront components render. Built from database rows in
// `src/lib/products.ts`; safe to import from client components (types only).

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export type ProductImage = { src: string; alt: string };

export type ProductSize = { label: string; available: boolean };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  categoryId: string;
  categorySlug: string;
  /** In euros. */
  price: number;
  color: string;
  badge?: string;
  description: string;
  details: string[];
  images: ProductImage[];
  sizes: ProductSize[];
  stock: { status: StockStatus; quantity?: number };
};
