import Link from "next/link";

import { ArrowRightIcon } from "@/components/icons";
import { ProductCard } from "@/components/product/product-card";
import { getNewArrivals } from "@/lib/products";

export async function NewArrivals() {
  const newArrivals = await getNewArrivals();

  return (
    <section aria-labelledby="new-arrivals-title" className="container-page pb-section">
      <header className="mb-8 flex items-end justify-between gap-6 border-t border-line pt-10 md:mb-12 md:pt-14">
        <div className="flex flex-col gap-3">
          <p className="text-eyebrow text-muted">Just Arrived</p>
          <h2 id="new-arrivals-title" className="heading-title">
            New This Season
          </h2>
        </div>
        <Link href="/collections/new-in" className="text-ui link hidden shrink-0 items-center gap-2 sm:inline-flex">
          View all <ArrowRightIcon className="size-4" />
        </Link>
      </header>

      <div className="grid-products">
        {newArrivals.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-12 flex justify-center sm:hidden">
        <Link href="/collections/new-in" className="btn btn-secondary btn-block">
          View all new arrivals
        </Link>
      </div>
    </section>
  );
}
