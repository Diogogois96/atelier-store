"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { SignOutButton } from "@/components/auth/sign-out-button";

// Only sections that exist. Shared with the header account menu.
export const accountLinks = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/details", label: "Personal details" },
];

// Account sections: a sideways-scrolling row of chips on small screens (like the
// category chips), a vertical list beside the content from lg.
export function AccountNav({ showAdmin = false }: { showAdmin?: boolean }) {
  return <AccountNavLinks pathname={usePathname()} showAdmin={showAdmin} />;
}

/**
 * The nav without reading the URL (`pathname` null: no active item), for a Suspense
 * fallback: usePathname() outside a boundary breaks routes without static params.
 */
export function AccountNavLinks({ pathname, showAdmin = false }: { pathname: string | null; showAdmin?: boolean }) {
  const items = showAdmin ? [...accountLinks, { href: "/admin", label: "Admin" }] : accountLinks;

  return (
    <nav aria-label="Account" className="-mx-gutter lg:mx-0">
      <ul className="flex gap-2 overflow-x-auto px-gutter pb-1 lg:flex-col lg:gap-0 lg:overflow-visible lg:border-t lg:border-line lg:px-0 lg:pb-0">
        {items.map((item) => {
          // A section stays active on its sub-pages (an order under Orders); Overview only on itself.
          const active =
            pathname === item.href || (item.href !== "/account" && !!pathname?.startsWith(`${item.href}/`));
          return (
            <li key={item.href} className="shrink-0 lg:border-b lg:border-line">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`chip lg:min-h-0 lg:w-full lg:rounded-none lg:border-0 lg:px-0 lg:py-4 lg:text-label lg:tracking-label lg:uppercase ${
                  active ? "border-ink lg:font-medium" : "lg:text-muted lg:hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0 lg:border-b lg:border-line">
          <SignOutButton className="chip cursor-pointer lg:min-h-0 lg:w-full lg:rounded-none lg:border-0 lg:px-0 lg:py-4 lg:text-label lg:tracking-label lg:text-muted lg:uppercase lg:hover:text-ink" />
        </li>
      </ul>
    </nav>
  );
}
