import type { Metadata } from "next";
import { Suspense } from "react";

import { getProductBySlug, getProductSlugs } from "@/lib/products";

import { ProductDetails } from "./product-details";
import { ProductDetailsSkeleton } from "./product-details-skeleton";

// Prerenders every product known at build time; products added later render on first
// visit. Cache Components rejects an empty list, so say how to fix an empty catalogue.
export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  if (slugs.length === 0) {
    throw new Error(
      "No products in the database: run `npm run db:migrate` and `npm run db:seed` against the DATABASE_URL used for this build.",
    );
  }
  return slugs;
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  return {
    title: product.name,
    description: product.description,
    openGraph: { images: [product.images[0].src] },
  };
}

// `params` is passed down unawaited: awaiting it here would tie the App Shell to
// one URL and stop it being reused across product links (instant navigation).
export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductDetailsSkeleton />}>
      <ProductDetails params={props.params} />
    </Suspense>
  );
}
