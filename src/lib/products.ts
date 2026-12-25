// Catalogue reads for the storefront. Pages call these, never `db` directly.
//
// Caching (required under `cacheComponents`): product details change rarely, so they are
// cached for hours under the "products" tag. Stock changes with every sale, so it is read
// separately, cached for minutes under the "stock" tag. The exported getters are plain
// functions that combine the two, so stock stays fresh without refetching the catalogue.
// After a write, call `revalidateCatalog()` or `revalidateStock()` (Server Actions or
// Route Handlers only).

import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { desc, eq, inArray, ne, sql } from "drizzle-orm";

import { db } from "@/db";
import { productStock, type categories, type products } from "@/db/catalog";
import type { Product } from "@/lib/product-types";

const PRODUCTS_TAG = "products";
const STOCK_TAG = "stock";

type ProductRow = typeof products.$inferSelect & { category: typeof categories.$inferSelect };
type StockLevel = { quantity: number; lowStockThreshold: number };

const withCategory = { category: true } as const;

/** Marks catalogue data stale; visitors get the old data while it refreshes. */
export function revalidateCatalog() {
  revalidateTag(PRODUCTS_TAG, "max");
}

/** Drops cached stock at once, so the next request never shows a stale level. */
export function revalidateStock() {
  revalidateTag(STOCK_TAG, { expire: 0 });
}

// --- cached reads -----------------------------------------------------------

async function getStockLevels(productIds: string[]): Promise<Record<string, StockLevel>> {
  "use cache";
  cacheTag(STOCK_TAG);
  cacheLife("minutes");

  if (productIds.length === 0) return {};
  const rows = await db
    .select()
    .from(productStock)
    .where(inArray(productStock.productId, productIds));
  return Object.fromEntries(
    rows.map((r) => [r.productId, { quantity: r.quantity, lowStockThreshold: r.lowStockThreshold }]),
  );
}

async function findProductBySlug(slug: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return (
    (await db.query.products.findFirst({
      where: (p) => eq(p.slug, slug),
      with: withCategory,
    })) ?? null
  );
}

async function findNewArrivals(limit: number) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return db.query.products.findMany({
    with: withCategory,
    orderBy: (p) => [desc(p.createdAt)],
    limit,
  });
}

async function findRelated(productId: string, categoryId: string, limit: number) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return db.query.products.findMany({
    where: (p) => ne(p.id, productId),
    with: withCategory,
    orderBy: (p) => [desc(sql`${p.categoryId} = ${categoryId}`), desc(p.createdAt)],
    limit,
  });
}

// --- mapping ----------------------------------------------------------------

/**
 * Stock status is derived, never stored. Sizes are a display list, not tracked stock, so
 * they are reconciled with it: nothing to sell means every size shows unavailable, and
 * no available size means the product is sold out whatever the quantity says.
 */
function toProduct(row: ProductRow, level: StockLevel | undefined): Product {
  const anySizeAvailable = row.sizes.some((s) => s.available);
  const quantity = anySizeAvailable ? (level?.quantity ?? 0) : 0;

  let stock: Product["stock"];
  if (quantity <= 0) stock = { status: "out_of_stock" };
  else if (quantity <= (level?.lowStockThreshold ?? 0)) stock = { status: "low_stock", quantity };
  else stock = { status: "in_stock" };

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category.name,
    categoryId: row.category.id,
    categorySlug: row.category.slug,
    price: row.priceCents / 100,
    color: row.color,
    badge: row.badge ?? undefined,
    description: row.description,
    details: row.details,
    images: row.images,
    sizes:
      stock.status === "out_of_stock"
        ? row.sizes.map((s) => ({ ...s, available: false }))
        : row.sizes,
    stock,
  };
}

async function withStock(rows: ProductRow[]): Promise<Product[]> {
  // Sorted so the same set of products always hits the same cache entry.
  const levels = await getStockLevels(rows.map((r) => r.id).sort());
  return rows.map((row) => toProduct(row, levels[row.id]));
}

// --- public getters ---------------------------------------------------------

export async function getProductSlugs() {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return db.query.products.findMany({ columns: { slug: true } });
}

export async function getNewArrivals(limit = 8) {
  return withStock(await findNewArrivals(limit));
}

export async function getProductBySlug(slug: string) {
  const row = await findProductBySlug(slug);
  if (!row) return null;
  const [product] = await withStock([row]);
  return product;
}

/** Same-category products first, then the rest of the catalogue. */
export async function getRelatedProducts(productId: string, categoryId: string, limit = 4) {
  return withStock(await findRelated(productId, categoryId, limit));
}
