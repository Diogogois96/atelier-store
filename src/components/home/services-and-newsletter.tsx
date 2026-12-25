import { NewsletterForm } from "@/components/home/newsletter-form";
import { services } from "@/lib/sample-data";

export function Services() {
  return (
    <section aria-label="Our services" className="border-y border-line">
      <div className="container-page">
        <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <li
              key={service.title}
              className="flex flex-col gap-2 bg-canvas px-6 py-8 text-center lg:py-12"
            >
              <h3 className="text-eyebrow">{service.title}</h3>
              <p className="text-caption text-muted">{service.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Newsletter() {
  return (
    <section aria-labelledby="newsletter-title" className="section container-prose text-center">
      <p className="text-eyebrow text-muted">Newsletter</p>
      <h2 id="newsletter-title" className="heading-title mt-4">
        Letters from the Atelier
      </h2>
      <p className="mx-auto mt-4 max-w-md text-muted">
        New collections, private sales and stories from the workshop, a few times a season.
      </p>
      <NewsletterForm />
    </section>
  );
}
