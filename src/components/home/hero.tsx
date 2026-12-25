import Image from "next/image";
import Link from "next/link";

import { hero } from "@/lib/sample-data";

export function Hero() {
  const [first, second] = hero.images;

  return (
    <section aria-labelledby="hero-title" className="relative bg-surface">
      <div className="grid md:grid-cols-2">
        <div className="relative aspect-2/3 md:aspect-auto md:h-[min(calc(100svh-7rem),62rem)] md:min-h-[36rem]">
          <Image
            src={first.src}
            alt={first.alt}
            fill
            preload
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover object-top"
          />
        </div>
        <div className="relative hidden md:block">
          <Image
            src={second.src}
            alt={second.alt}
            fill
            preload
            sizes="50vw"
            className="object-cover object-center"
          />
        </div>
      </div>

      <div className="scrim" />

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 px-gutter pb-12 text-center text-inverse md:pb-20">
        <p className="text-eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title" className="heading-display">
          {hero.title}
        </h1>
        <p className="max-w-md text-body text-inverse/90">{hero.description}</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Link href="/collections/women" className="btn btn-inverse">
            Shop Women
          </Link>
          <Link href="/collections/men" className="btn btn-inverse">
            Shop Men
          </Link>
        </div>
      </div>
    </section>
  );
}
