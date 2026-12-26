import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AccountHeader, AccountPageSkeleton } from "@/components/account/account-section";
import { ArrowRightIcon } from "@/components/icons";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

// src/proxy.ts redirects visitors without a session cookie; requireUser is the real check.
export default function AccountOverviewPage() {
  return (
    <Suspense fallback={<AccountPageSkeleton rows={2} />}>
      <AccountOverview />
    </Suspense>
  );
}

async function AccountOverview() {
  const user = await requireUser("/account");
  const firstName = user.name.split(" ")[0];

  const tiles = [
    {
      href: "/account/details",
      title: "Personal details",
      body: (
        <>
          {user.name}
          <br />
          <span className="break-all">{user.email}</span>
        </>
      ),
      action: "View details",
    },
    {
      href: "/account/orders",
      title: "Orders",
      body: "Payment status, totals and the pieces in every order you have placed.",
      action: "View orders",
    },
    {
      href: "/collections/new-in",
      title: "New arrivals",
      body: "The latest pieces from the atelier, added as they leave the workshop.",
      action: "Shop new in",
    },
  ];

  return (
    <>
      <AccountHeader
        title={`Hello, ${firstName}`}
        intro="Your orders and details in one place."
      />
      <ul className="grid gap-grid sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((tile) => (
          <li key={tile.href} className="group relative flex flex-col gap-3 bg-surface p-6 md:p-8">
            <h2 className="heading-section">
              <Link href={tile.href} className="after:absolute after:inset-0">
                {tile.title}
              </Link>
            </h2>
            <p className="flex-1 text-caption text-muted">{tile.body}</p>
            <span className="text-ui inline-flex items-center gap-2" aria-hidden="true">
              {tile.action}
              <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
