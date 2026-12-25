import Image from "next/image";
import Link from "next/link";

import { editorial } from "@/lib/sample-data";

export function EditorialBanner() {
  const { banner } = editorial;

  return (
    <section aria-labelledby="banner-title" className="media-hero">
      <Image src={banner.image} alt={banner.alt} fill sizes="100vw" className="object-cover" />
      <div className="scrim" />
      <div className="absolute inset-x-0 bottom-0">
        <div className="container-page flex flex-col items-start gap-4 pb-10 text-inverse md:pb-16">
          <p className="text-eyebrow">{banner.eyebrow}</p>
          <h2 id="banner-title" className="heading-display max-w-2xl">
            {banner.title}
          </h2>
          <p className="max-w-sm text-body text-inverse/90">{banner.description}</p>
          <Link href={banner.href} className="btn btn-inverse mt-2">
            Discover the Edit
          </Link>
        </div>
      </div>
    </section>
  );
}

export function AtelierStory() {
  const { story } = editorial;

  return (
    <section aria-labelledby="story-title" className="section container-page">
      <div className="grid-editorial items-center gap-y-10">
        <div className="col-span-4 md:col-span-6 lg:col-span-5 lg:col-start-2">
          <div className="relative aspect-portrait overflow-hidden bg-surface">
            <Image
              src={story.image}
              alt={story.alt}
              fill
              sizes="(min-width: 1024px) 40vw, (min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="col-span-4 md:col-span-6 md:pl-8 lg:col-span-4 lg:col-start-8 lg:pl-0">
          <p className="text-eyebrow text-muted">{story.eyebrow}</p>
          <h2 id="story-title" className="heading-title mt-4">
            {story.title}
          </h2>
          <div className="mt-6 flex flex-col gap-4 text-muted">
            {story.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <Link href={story.href} className="btn btn-secondary mt-8">
            Our Craft
          </Link>
        </div>
      </div>
    </section>
  );
}
