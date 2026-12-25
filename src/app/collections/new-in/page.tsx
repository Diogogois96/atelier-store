import type { Metadata } from "next";

import { ProductListing } from "@/components/product/product-listing";
import { getCategories, getNewArrivals } from "@/lib/products";

// The header nav and the homepage "View all" link both point here.
const NEW_ARRIVALS_LIMIT = 24;

export const metadata: Metadata = {
  title: "New Arrivals",
  description: "The latest pieces from the atelier, newest first.",
};

export default async function NewArrivalsPage() {
  const [products, categories] = await Promise.all([
    getNewArrivals(NEW_ARRIVALS_LIMIT),
    getCategories(),
  ]);

  return (
    <ProductListing
      breadcrumb="New In"
      eyebrow="Just Arrived"
      title="New Arrivals"
      intro="The latest pieces from the atelier, made in small runs and added as they leave the workshop."
      products={products}
      emptyMessage="New pieces are on their way. Check back soon."
      categories={categories}
    />
  );
}
