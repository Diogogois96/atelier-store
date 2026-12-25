import Image from "next/image";
import Link from "next/link";

import { HeartIcon } from "@/components/icons";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/product-types";

export function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock.status === "out_of_stock";
  const badge = soldOut ? "Sold out" : product.badge;

  return (
    <article className="group relative">
      <div className="media-product">
        <Image
          src={product.images[0].src}
          alt={product.images[0].alt}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
          className={`group-hover:scale-103 ${soldOut ? "opacity-60" : ""}`}
        />
        {badge && (
          <span className="absolute top-3 left-3 bg-canvas px-2 py-1 text-micro uppercase">
            {badge}
          </span>
        )}
        <button
          type="button"
          className="btn-icon absolute top-0 right-0 z-10"
          aria-label={`Add ${product.name} to wishlist`}
        >
          <HeartIcon />
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-1">
        <p className="text-micro text-muted uppercase">{product.category}</p>
        <h3 className="text-caption">
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">
            {product.name}
          </Link>
        </h3>
        <p className="text-price">{formatPrice(product.price)}</p>
      </div>
    </article>
  );
}
