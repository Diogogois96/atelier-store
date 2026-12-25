import Image from "next/image";
import Link from "next/link";

import { collections } from "@/lib/sample-data";

export function FeaturedCollections() {
  return (
    <section aria-labelledby="collections-title" className="section container-page">
      <header className="mb-10 flex flex-col items-center gap-3 text-center md:mb-14">
        <p className="text-eyebrow text-muted">Featured</p>
        <h2 id="collections-title" className="heading-title">
          Explore the Collections
        </h2>
      </header>

      <ul className="grid gap-x-grid gap-y-10 md:grid-cols-3">
        {collections.map((collection) => (
          <li key={collection.slug} className="group relative">
            <div className="media-product">
              <Image
                src={collection.image}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="group-hover:scale-103"
              />
            </div>
            <div className="mt-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="heading-section">
                  <Link
                    href={`/collections/${collection.slug}`}
                    className="after:absolute after:inset-0"
                  >
                    {collection.title}
                  </Link>
                </h3>
                <p className="mt-1 text-caption text-muted">{collection.description}</p>
              </div>
              <span className="btn btn-ghost shrink-0" aria-hidden="true">
                Shop
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
