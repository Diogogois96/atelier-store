import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductListing, ProductListingSkeleton } from "@/components/product/product-listing";
import { SearchForm, SearchFormSkeleton } from "@/components/product/search-form";
import {
  getCategories,
  getNewArrivals,
  normalizeSearchQuery,
  searchProducts,
} from "@/lib/products";

// Shown before anything is searched, so the page is never empty.
const SUGGESTION_LIMIT = 8;

export const metadata: Metadata = {
  title: "Search",
  description: "Search the atelier's collection.",
  // Result pages are endless variations of the catalogue; keep them out of the index.
  robots: { index: false, follow: true },
};

// `searchParams` is runtime data, so the results stream in behind the skeleton.
export default function SearchPage(props: PageProps<"/search">) {
  return (
    <Suspense
      fallback={
        <ProductListingSkeleton>
          <SearchFormSkeleton />
        </ProductListingSkeleton>
      }
    >
      <SearchResults searchParams={props.searchParams} />
    </Suspense>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const query = normalizeSearchQuery((await searchParams).q);
  const [products, categories] = await Promise.all([
    query ? searchProducts(query) : getNewArrivals(SUGGESTION_LIMIT),
    getCategories(),
  ]);

  const count = `${products.length} ${products.length === 1 ? "piece" : "pieces"}`;

  return (
    <ProductListing
      breadcrumb="Search"
      eyebrow="Search"
      title={query ? `“${query}”` : "Find a piece"}
      intro={query ? undefined : "Search by name, material, colour or category."}
      products={products}
      resultsLabel={query ? `${count} found` : "Just arrived"}
      emptyMessage="Nothing matches that search. Try another word, or browse a category above."
      emptyAction={{ href: "/collections/new-in", label: "View new arrivals" }}
      categories={categories}
    >
      <SearchForm query={query} />
    </ProductListing>
  );
}
