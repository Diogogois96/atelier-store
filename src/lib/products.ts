// Catalogue reads for the storefront. Pages call these, never `db` directly.
//
// Caching (required under `cacheComponents`): product details change rarely, so they are
// cached for hours under the "products" tag. Stock changes with every sale, so it is read
// separately, cached for minutes under the "stock" tag. The exported getters are plain
// functions that combine the two, so stock stays fresh without refetching the catalogue.
// After a write, call `revalidateCatalog()` or `revalidateStock()` (Server Actions or
// Route Handlers only).

import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { and, asc, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { categories, productStock, type products } from "@/db/catalog";
import type { CartProduct } from "@/lib/cart/types";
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

async function findCategoryBySlug(slug: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return (
    (await db.query.categories.findFirst({
      where: (c) => eq(c.slug, slug),
      columns: { id: true, slug: true, name: true },
    })) ?? null
  );
}

async function findCollectionBySlug(slug: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return (
    (await db.query.collections.findFirst({
      where: (c) => eq(c.slug, slug),
      columns: { id: true, slug: true, name: true, description: true },
    })) ?? null
  );
}

/** Products of a curated collection, in their curated order. */
async function findCollectionProducts(collectionId: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  const rows = await db.query.collectionProducts.findMany({
    where: (cp) => eq(cp.collectionId, collectionId),
    orderBy: (cp) => [asc(cp.position)],
    with: { product: { with: withCategory } },
  });
  return rows.map((r) => r.product);
}

async function findCategoryProducts(categoryId: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return db.query.products.findMany({
    where: (p) => eq(p.categoryId, categoryId),
    with: withCategory,
    orderBy: (p) => [desc(p.createdAt)],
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

/** LIKE wildcards in user input are matched literally. */
function containsPattern(term: string) {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/**
 * Every term must appear in the name, colour, description, details or category name.
 * Products whose name contains the whole query come first, then the newest.
 */
async function findSearchMatches(terms: string[], limit: number) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  const phrase = containsPattern(terms.join(" "));
  return db.query.products.findMany({
    where: (p) =>
      and(
        ...terms.map((term) => {
          const pattern = containsPattern(term);
          return or(
            ilike(p.name, pattern),
            ilike(p.color, pattern),
            ilike(p.description, pattern),
            sql`array_to_string(${p.details}, ' ') ilike ${pattern}`,
            inArray(
              p.categoryId,
              db.select({ id: categories.id }).from(categories).where(ilike(categories.name, pattern)),
            ),
          );
        }),
      ),
    with: withCategory,
    orderBy: (p) => [desc(sql`${p.name} ilike ${phrase}`), desc(p.createdAt)],
    limit,
  });
}

/** What the bag needs per product; sizes decide which lines can be bought. */
async function findCartRows(productIds: string[]) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  if (productIds.length === 0) return [];
  return db.query.products.findMany({
    where: (p) => inArray(p.id, productIds),
    columns: { id: true, slug: true, name: true, priceCents: true, images: true, sizes: true },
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

/** Every category, for the category links on collection pages. */
export async function getCategories() {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  return db.query.categories.findMany({
    columns: { slug: true, name: true },
    orderBy: (c) => [asc(c.name)],
  });
}

/** Slugs served at /collections/<slug>: curated collections and categories. */
export async function getCollectionSlugs() {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");

  const [curated, cats] = await Promise.all([
    db.query.collections.findMany({ columns: { slug: true } }),
    db.query.categories.findMany({ columns: { slug: true } }),
  ]);
  return [...curated, ...cats];
}

export type CollectionPage = {
  kind: "collection" | "category";
  slug: string;
  name: string;
  description?: string;
  products: Product[];
};

/**
 * A curated collection (in its curated order) or, failing that, a category (newest
 * first). Null when the slug is neither. Seed data keeps the two sets of slugs apart.
 */
export async function getCollectionPage(slug: string): Promise<CollectionPage | null> {
  const collection = await findCollectionBySlug(slug);
  if (collection) {
    return {
      kind: "collection",
      slug: collection.slug,
      name: collection.name,
      description: collection.description,
      products: await withStock(await findCollectionProducts(collection.id)),
    };
  }

  const category = await findCategoryBySlug(slug);
  if (!category) return null;
  return {
    kind: "category",
    slug: category.slug,
    name: category.name,
    products: await withStock(await findCategoryProducts(category.id)),
  };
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

const MAX_QUERY_LENGTH = 64;
const MAX_QUERY_TERMS = 6;

/**
 * Normalises a raw `?q=` value: trimmed, single-spaced, lower-cased and capped, so
 * equivalent searches share one cache entry and long input can't build huge queries.
 */
export function normalizeSearchQuery(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return (value ?? "").trim().replace(/\s+/g, " ").toLowerCase().slice(0, MAX_QUERY_LENGTH).trim();
}

/** Products matching every word of an already-normalised query; empty for no query. */
export async function searchProducts(query: string, limit = 48) {
  const terms = query.split(" ").filter(Boolean).slice(0, MAX_QUERY_TERMS);
  if (terms.length === 0) return [];
  return withStock(await findSearchMatches(terms, limit));
}

/**
 * Products in the bag, keyed by id, with stock read live from the database (not the
 * "minutes" cache), so the bag never allows more than is really left. Prices come from
 * the "products" cache, like the product pages. Callers must already be request-time
 * code (a Server Action, or a component that has read cookies).
 */
export async function getCartProducts(productIds: string[]): Promise<Map<string, CartProduct>> {
  const ids = [...new Set(productIds)].sort();
  if (ids.length === 0) return new Map();

  const [rows, stock] = await Promise.all([
    findCartRows(ids),
    db
      .select({
        productId: productStock.productId,
        quantity: productStock.quantity,
        lowStockThreshold: productStock.lowStockThreshold,
      })
      .from(productStock)
      .where(inArray(productStock.productId, ids)),
  ]);
  const levels = new Map(stock.map((s) => [s.productId, s]));

  return new Map(
    rows.map((row) => [
      row.id,
      {
        id: row.id,
        slug: row.slug,
        name: row.name,
        priceCents: row.priceCents,
        image: row.images[0] ?? null,
        sizes: row.sizes,
        // Same reconciliation as toProduct: no available size means nothing to sell.
        stockQuantity: row.sizes.some((s) => s.available) ? (levels.get(row.id)?.quantity ?? 0) : 0,
        lowStockThreshold: levels.get(row.id)?.lowStockThreshold ?? 0,
      },
    ]),
  );
}
