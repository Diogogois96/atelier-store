import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/product/product-card";
import { ProductAccordion } from "@/components/product/product-accordion";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchase } from "@/components/product/product-purchase";
import { StockStatus } from "@/components/product/stock-status";
import { formatPrice } from "@/lib/format";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";
import { shippingNote } from "@/lib/sample-data";

// Reads the URL param, so it renders inside the page's <Suspense> boundary and
// the rest of the route stays in the App Shell shared by every product link.
export async function ProductDetails({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  // Streams the not-found UI with `noindex`. The HTTP status stays 200 because the shell
  // has already been sent (Cache Components). A true 404 would need a slug check in
  // proxy.ts, i.e. a database lookup on every product request; not worth it for now.
  if (!product) notFound();

  const related = await getRelatedProducts(product.id, product.categoryId);

  return (
    <>
      <div className="container-page pt-4 pb-section lg:pt-6">
        <nav aria-label="Breadcrumb" className="mb-4 lg:mb-6">
          <ol className="flex flex-wrap items-center gap-2 text-micro text-muted uppercase">
            <li>
              <Link href="/" className="link">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={`/collections/${product.categorySlug}`} className="link">
                {product.category}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-grid">
          <div className="lg:col-span-7">
            <ProductGallery images={product.images} />
          </div>

          <div className="lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9">
            <div className="flex flex-col gap-8 lg:sticky lg:top-[calc(var(--spacing-header-lg)+2.75rem+2rem)]">
              <header className="flex flex-col gap-3">
                <p className="text-eyebrow text-muted">{product.category}</p>
                <h1 className="heading-title">{product.name}</h1>
                <p className="text-price text-lead">{formatPrice(product.price)}</p>
                <p className="text-micro text-muted">Import duties and taxes included.</p>
              </header>

              <div className="flex flex-col gap-3 border-t border-line pt-6">
                <p className="text-caption">
                  <span className="text-muted">Colour: </span>
                  {product.color}
                </p>
                <StockStatus stock={product.stock} />
              </div>

              <ProductPurchase product={product} />

              <ul className="flex flex-col gap-2 text-caption text-muted">
                <li>Complimentary express shipping and returns</li>
                <li>Signature gift packaging available</li>
                <li>
                  Need advice?{" "}
                  <Link href="/contact" className="link-underline text-ink">
                    Contact client services
                  </Link>
                </li>
              </ul>

              <ProductAccordion
                items={[
                  { title: "Description", open: true, content: <p>{product.description}</p> },
                  {
                    title: "Details & Care",
                    content: (
                      <ul className="flex list-disc flex-col gap-1.5 pl-4">
                        {product.details.map((detail) => (
                          <li key={detail}>{detail}</li>
                        ))}
                      </ul>
                    ),
                  },
                  { title: "Delivery & Returns", content: <p>{shippingNote}</p> },
                ]}
              />

            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby="related-title" className="container-page pb-section">
        <header className="mb-8 flex flex-col gap-3 border-t border-line pt-10 md:mb-12 md:pt-14">
          <p className="text-eyebrow text-muted">Complete the Look</p>
          <h2 id="related-title" className="heading-title">
            You May Also Like
          </h2>
        </header>
        <div className="grid-products md:max-xl:[&>*:nth-child(4)]:hidden">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </>
  );
}
