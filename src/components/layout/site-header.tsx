import Link from "next/link";

import { BagIcon, HeartIcon, SearchIcon, UserIcon } from "@/components/icons";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { navLinks } from "@/lib/sample-data";

export function AnnouncementBar() {
  return (
    <div className="bg-ink text-inverse">
      <p className="container-page text-label py-2.5 text-center tracking-label uppercase">
        Complimentary shipping &amp; returns
      </p>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <div className="container-page grid h-header grid-cols-[1fr_auto_1fr] items-center lg:h-header-lg">
        <div className="flex items-center gap-1">
          <MobileMenu links={navLinks} />
          <button type="button" className="btn-icon hidden lg:inline-flex" aria-label="Search">
            <SearchIcon />
          </button>
        </div>

        <Link
          href="/"
          className="font-display text-[1.625rem] leading-none tracking-[0.28em] uppercase lg:text-[2rem]"
          aria-label="Atelier, home"
        >
          Atelier
        </Link>

        <div className="flex items-center justify-end gap-1">
          <button type="button" className="btn-icon lg:hidden" aria-label="Search">
            <SearchIcon />
          </button>
          <Link href="/account" className="btn-icon hidden sm:inline-flex" aria-label="Account">
            <UserIcon />
          </Link>
          <Link href="/wishlist" className="btn-icon hidden sm:inline-flex" aria-label="Wishlist">
            <HeartIcon />
          </Link>
          <Link href="/bag" className="btn-icon relative" aria-label="Shopping bag, 0 items">
            <BagIcon />
          </Link>
        </div>
      </div>

      <nav aria-label="Main" className="hidden border-t border-line lg:block">
        <ul className="container-page flex h-11 items-center justify-center gap-10">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-ui link">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
