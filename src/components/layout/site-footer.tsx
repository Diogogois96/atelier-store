import Link from "next/link";

import { footerColumns } from "@/lib/sample-data";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-inverse">
      <div className="container-page grid gap-12 pt-16 pb-10 md:grid-cols-12 md:gap-grid md:pt-24">
        <div className="md:col-span-4">
          <Link
            href="/"
            className="font-display text-[2rem] leading-none tracking-[0.28em] uppercase"
          >
            Atelier
          </Link>
          <p className="mt-6 max-w-xs text-caption text-subtle">
            Contemporary ready-to-wear and accessories, made in small runs by
            hand.
          </p>
        </div>

        {footerColumns.map((column) => (
          <div key={column.title} className="md:col-span-2 md:col-start-auto">
            <h2 className="text-eyebrow">{column.title}</h2>
            <ul className="mt-5 flex flex-col gap-3">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="link text-caption text-subtle hover:text-inverse">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-2 py-6 text-micro text-subtle uppercase sm:flex-row sm:justify-between">
          <p>© 2026 Atelier. All rights reserved.</p>
          <p>Prices in EUR €</p>
        </div>
      </div>
    </footer>
  );
}
