import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductListing, ProductListingSkeleton } from "@/components/product/product-listing";
import { getCategories, getCollectionPage, getCollectionSlugs } from "@/lib/products";

// One page per curated collection (Women, Men, ...) and per category (Knitwear, ...).
// `/collections/new-in` is a static route and wins over this one. Cache Components
// rejects an empty list, so say how to fix it.
export async function generateStaticParams() {
  const slugs = await getCollectionSlugs();
  if (slugs.length === 0) {
    throw new Error(
      "No collections or categories in the database: run `npm run db:migrate` and `npm run db:seed` against the DATABASE_URL used for this build.",
    );
  }
  return slugs;
}

export async function generateMetadata(props: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const page = await getCollectionPage(slug);
  if (!page) return {};

  return {
    title: page.name,
    description:
      page.description ?? `Shop ${page.name.toLowerCase()} from the atelier, made in small runs.`,
  };
}

// `params` is passed down unawaited, as on the product page, so the App Shell is
// shared across collection links.
export default function CollectionPage(props: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<ProductListingSkeleton />}>
      <CollectionListing params={props.params} />
    </Suspense>
  );
}

async function CollectionListing({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [page, categories] = await Promise.all([getCollectionPage(slug), getCategories()]);
  // Streams the not-found UI with `noindex` but HTTP 200, like unknown product slugs.
  if (!page) notFound();

  return (
    <ProductListing
      breadcrumb={page.name}
      eyebrow={page.kind === "collection" ? "Collection" : "Category"}
      title={page.name}
      intro={page.description}
      products={page.products}
      emptyMessage="Nothing here right now. New pieces are on their way."
      categories={categories}
      activeCategory={page.kind === "category" ? page.slug : undefined}
    />
  );
}
