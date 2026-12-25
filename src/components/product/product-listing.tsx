import Link from "next/link";
import type { ReactNode } from "react";

import { CategoryChips } from "@/components/product/category-chips";
import { ProductCard } from "@/components/product/product-card";
import type { Product } from "@/lib/product-types";

type ProductListingProps = {
  /** Last breadcrumb item and the page's place in the catalogue. */
  breadcrumb: string;
  eyebrow: string;
  title: string;
  intro?: string;
  products: Product[];
  emptyMessage: string;
  /** Where the empty state sends visitors; the homepage by default. */
  emptyAction?: { href: string; label: string };
  /** Replaces the piece count above the grid. */
  resultsLabel?: string;
  /** Rendered under the header, before the category links (e.g. a search form). */
  children?: ReactNode;
  /** Category links shown under the header; the current one is highlighted. */
  categories?: { slug: string; name: string }[];
  activeCategory?: string;
};

// Shared layout for collection pages (New Arrivals, categories): breadcrumb,
// centred header, category links, piece count and the product grid.
export function ProductListing({
  breadcrumb,
  eyebrow,
  title,
  intro,
  products,
  emptyMessage,
  emptyAction = { href: "/", label: "Return to the homepage" },
  resultsLabel,
  children,
  categories,
  activeCategory,
}: ProductListingProps) {
  return (
    <div className="container-page pt-4 pb-section lg:pt-6">
      <nav aria-label="Breadcrumb" className="mb-4 lg:mb-6">
        <ol className="flex flex-wrap items-center gap-2 text-micro text-muted uppercase">
          <li>
            <Link href="/" className="link">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {breadcrumb}
          </li>
        </ol>
      </nav>

      <header className="mb-8 flex flex-col items-center gap-3 pt-6 text-center md:mb-12 md:pt-10">
        <p className="text-eyebrow text-muted">{eyebrow}</p>
        <h1 className="heading-title">{title}</h1>
        {intro && <p className="max-w-md text-muted">{intro}</p>}
      </header>

      {children}

      {categories && categories.length > 0 && (
        <CategoryChips categories={categories} activeCategory={activeCategory} />
      )}

      {products.length > 0 ? (
        <>
          <p className="mb-6 border-t border-line pt-6 text-micro text-muted uppercase">
            {resultsLabel ?? `${products.length} ${products.length === 1 ? "piece" : "pieces"}`}
          </p>
          <div className="grid-products">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-5 border-t border-line pt-12 text-center">
          <p className="text-muted">{emptyMessage}</p>
          <Link href={emptyAction.href} className="btn btn-secondary">
            {emptyAction.label}
          </Link>
        </div>
      )}
    </div>
  );
}

// Mirrors ProductListing so nothing shifts when the content streams in.
export function ProductListingSkeleton({ children }: { children?: ReactNode }) {
  const bar = "animate-pulse bg-surface";

  return (
    <div aria-busy="true" aria-label="Loading products" className="container-page pt-4 pb-section lg:pt-6">
      <div className={`mb-4 h-4 w-40 lg:mb-6 ${bar}`} />
      <div className="mb-8 flex flex-col items-center gap-3 pt-6 md:mb-12 md:pt-10">
        <div className={`h-3 w-24 ${bar}`} />
        <div className={`h-10 w-64 ${bar}`} />
      </div>
      {children}
      <div className="mb-8 flex justify-center gap-2 overflow-hidden md:mb-10">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`h-9 w-24 shrink-0 rounded-pill ${bar}`} />
        ))}
      </div>
      <div className="mb-6 border-t border-line pt-6">
        <div className={`h-4 w-16 ${bar}`} />
      </div>
      <div className="grid-products">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <div className={`aspect-product ${bar}`} />
            <div className="mt-4 flex flex-col gap-2">
              <div className={`h-3 w-16 ${bar}`} />
              <div className={`h-4 w-3/4 ${bar}`} />
              <div className={`h-4 w-12 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
