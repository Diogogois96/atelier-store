// Seeds the catalogue. Run with `npm run db:seed` (reads .env.local, then .env).
//
// Default: inserts only categories, products, stock rows, collections and collection
// memberships that don't exist yet, so edits and real stock levels are never
// overwritten. Safe to run again.
// `npm run db:seed -- --reset`: overwrites every seeded row with the seed values
// (text, prices, order, stock) and replaces the products of each seeded collection.
// Refused on the production branch unless `--force`.

import { inArray, sql } from "drizzle-orm";

import { db } from "./index";
import { categories, collectionProducts, collections, products, productStock } from "./catalog";
import { seedCategories, seedCollections, seedProducts } from "./seed-data";

const reset = process.argv.includes("--reset");
const force = process.argv.includes("--force");

const categoryId = (slug: string) => sql`(select id from ${categories} where slug = ${slug})`;
const productId = (slug: string) => sql`(select id from ${products} where slug = ${slug})`;
const collectionId = (slug: string) => sql`(select id from ${collections} where slug = ${slug})`;

// Catch seed mistakes before touching the database: a missing product would surface as
// an unhelpful NOT NULL error, and a clashing slug would hide a category page.
function checkSeedData() {
  const productSlugs = new Set(seedProducts.map((p) => p.slug));
  const categorySlugs = new Set(seedCategories.map((c) => c.slug));
  for (const collection of seedCollections) {
    if (categorySlugs.has(collection.slug)) {
      throw new Error(`Collection "${collection.slug}" has the same slug as a category.`);
    }
    for (const slug of collection.products) {
      if (!productSlugs.has(slug)) {
        throw new Error(`Collection "${collection.slug}" lists unknown product "${slug}".`);
      }
    }
  }
}

async function main() {
  const branch = process.env.NEON_BRANCH;
  if (reset && branch === "production" && !force) {
    throw new Error(
      'Refusing to --reset the "production" branch: it would overwrite real data. Add --force if you mean it.',
    );
  }

  checkSeedData();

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

  const collectionRows = db.insert(collections).values(
    seedCollections.map(({ slug, name, description }) => ({ slug, name, description })),
  );

  const membershipRows = db.insert(collectionProducts).values(
    seedCollections.flatMap((c) =>
      c.products.map((slug, position) => ({
        collectionId: collectionId(c.slug),
        productId: productId(slug),
        position,
      })),
    ),
  );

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
      collectionRows.onConflictDoUpdate({
        target: collections.slug,
        set: { name: sql`excluded.name`, description: sql`excluded.description` },
      }),
      // Replace the membership of seeded collections, so removed products drop out.
      db.delete(collectionProducts).where(
        inArray(
          collectionProducts.collectionId,
          db
            .select({ id: collections.id })
            .from(collections)
            .where(inArray(collections.slug, seedCollections.map((c) => c.slug))),
        ),
      ),
      membershipRows,
    ]);
  } else {
    await db.batch([
      categoryRows.onConflictDoNothing({ target: categories.slug }),
      productRows.onConflictDoNothing({ target: products.slug }),
      stockRows.onConflictDoNothing({ target: productStock.productId }),
      collectionRows.onConflictDoNothing({ target: collections.slug }),
      membershipRows.onConflictDoNothing(),
    ]);
  }

  const mode = reset ? "reset" : "insert missing";
  console.log(
    `Seed (${mode}) on branch ${branch ?? "unknown"}: ${seedCategories.length} categories, ${seedProducts.length} products, ${seedCollections.length} collections.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
