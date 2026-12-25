// Seeds the catalogue. Run with `npm run db:seed` (reads .env.local, then .env).
//
// Default: inserts only categories, products and stock rows that don't exist yet, so
// edits and real stock levels are never overwritten. Safe to run again.
// `npm run db:seed -- --reset`: overwrites every seeded row with the seed values
// (text, prices, order, stock). Refused on the production branch unless `--force`.

import { sql } from "drizzle-orm";

import { db } from "./index";
import { categories, products, productStock } from "./catalog";
import { seedCategories, seedProducts } from "./seed-data";

const reset = process.argv.includes("--reset");
const force = process.argv.includes("--force");

const categoryId = (slug: string) => sql`(select id from ${categories} where slug = ${slug})`;
const productId = (slug: string) => sql`(select id from ${products} where slug = ${slug})`;

async function main() {
  const branch = process.env.NEON_BRANCH;
  if (reset && branch === "production" && !force) {
    throw new Error(
      'Refusing to --reset the "production" branch: it would overwrite real data. Add --force if you mean it.',
    );
  }

  // The first product listed is the newest, so new arrivals keep the listed order.
  const now = Date.now();
  const createdAt = (index: number) => new Date(now - index * 60_000);

  const categoryRows = db.insert(categories).values(seedCategories);

  const productRows = db.insert(products).values(
    seedProducts.map((p, i) => ({
      slug: p.slug,
      name: p.name,
      description: p.description,
      categoryId: categoryId(p.categorySlug),
      priceCents: p.priceCents,
      color: p.color,
      badge: p.badge ?? null,
      details: p.details,
      images: p.images,
      sizes: p.sizes,
      createdAt: createdAt(i),
    })),
  );

  const stockRows = db
    .insert(productStock)
    .values(seedProducts.map((p) => ({ productId: productId(p.slug), quantity: p.stockQuantity })));

  // neon-http has no interactive transactions; a batch runs as one atomic transaction.
  // IDs are resolved with subqueries so every statement can go in the same batch.
  if (reset) {
    await db.batch([
      categoryRows.onConflictDoUpdate({
        target: categories.slug,
        set: { name: sql`excluded.name` },
      }),
      productRows.onConflictDoUpdate({
        target: products.slug,
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          categoryId: sql`excluded.category_id`,
          priceCents: sql`excluded.price_cents`,
          color: sql`excluded.color`,
          badge: sql`excluded.badge`,
          details: sql`excluded.details`,
          images: sql`excluded.images`,
          sizes: sql`excluded.sizes`,
          createdAt: sql`excluded.created_at`,
        },
      }),
      stockRows.onConflictDoUpdate({
        target: productStock.productId,
        set: { quantity: sql`excluded.quantity` },
      }),
    ]);
  } else {
    await db.batch([
      categoryRows.onConflictDoNothing({ target: categories.slug }),
      productRows.onConflictDoNothing({ target: products.slug }),
      stockRows.onConflictDoNothing({ target: productStock.productId }),
    ]);
  }

  const mode = reset ? "reset" : "insert missing";
  console.log(
    `Seed (${mode}) on branch ${branch ?? "unknown"}: ${seedCategories.length} categories, ${seedProducts.length} products.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
