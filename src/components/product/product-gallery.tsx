import Image from "next/image";

import type { ProductImage } from "@/lib/product-types";

// Mobile: full-bleed swipeable strip with a peek of the next image.
// Desktop: large lead image with the rest in a two-up grid.
export function ProductGallery({ images }: { images: ProductImage[] }) {
  return (
    <div className="-mx-gutter lg:mx-0">
      <ul
        aria-label="Product images"
        className="flex snap-x snap-mandatory gap-1 overflow-x-auto [scrollbar-width:none] lg:grid lg:grid-cols-2 lg:gap-grid lg:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {images.map((image, i) => (
          <li
            key={image.src}
            className={`w-[88%] shrink-0 snap-start sm:w-[60%] lg:w-auto ${
              i === 0 ? "lg:col-span-2" : ""
            }`}
          >
            <div className="media-product">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                preload={i === 0}
                sizes={
                  i === 0
                    ? "(min-width: 1024px) 58vw, (min-width: 640px) 60vw, 88vw"
                    : "(min-width: 1024px) 29vw, (min-width: 640px) 60vw, 88vw"
                }
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 px-gutter text-micro text-muted uppercase lg:hidden">
        Swipe for more · {images.length} images
      </p>
    </div>
  );
}
