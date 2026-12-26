import Link from "next/link";

import { BagSync } from "@/components/cart/bag-sync";
import { CartLine } from "@/components/cart/cart-line";
import { CartSummary } from "@/components/cart/cart-summary";
import { BagIcon } from "@/components/icons";
import { getCart } from "@/lib/cart/cart";
import { getCurrentUser } from "@/lib/session";
import { navLinks } from "@/lib/sample-data";

// Reads the bag cookie and live stock, so it renders inside the page's <Suspense>.
export async function BagContents() {
  const [{ cart, needsSync }, user] = await Promise.all([getCart(), getCurrentUser()]);

  return (
    <>
      <BagSync needsSync={needsSync} />
      {cart.lines.length === 0 ? <EmptyBag /> : <FilledBag cart={cart} signedIn={Boolean(user)} />}
    </>
  );
}

function FilledBag({ cart, signedIn }: { cart: Awaited<ReturnType<typeof getCart>>["cart"]; signedIn: boolean }) {
  return (
    <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-grid">
      <section aria-label="Items in your bag" className="lg:col-span-8">
        <p className="border-b border-line pb-4 text-micro text-muted uppercase">
          {cart.lines.length} {cart.lines.length === 1 ? "piece" : "pieces"}
        </p>
        <ul>
          {cart.lines.map((line) => (
            <CartLine key={`${line.productId}:${line.size}`} line={line} />
          ))}
        </ul>
      </section>
      <div className="lg:col-span-4">
        <div className="lg:sticky lg:top-[calc(var(--spacing-header-lg)+2.75rem+2rem)]">
          <CartSummary cart={cart} signedIn={signedIn} />
        </div>
      </div>
    </div>
  );
}

function EmptyBag() {
  return (
    <div className="container-prose flex flex-col items-center gap-5 border-t border-line pt-12 text-center md:pt-16">
      <BagIcon className="size-10 text-subtle" />
      <h2 className="heading-section">Your bag is empty</h2>
      <p className="text-muted">Pieces you add to your bag are kept here for 30 days.</p>
      <Link href="/collections/new-in" className="btn btn-primary mt-2">
        Shop new arrivals
      </Link>
      <nav aria-label="Browse collections" className="mt-4">
        <ul className="flex flex-wrap justify-center gap-2">
          {navLinks
            .filter((link) => link.href !== "/collections/new-in")
            .map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="chip">
                  {link.label}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </div>
  );
}

export function BagContentsSkeleton() {
  return (
    <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-grid" aria-hidden="true">
      <div className="lg:col-span-8">
        <div className="mb-6 h-4 w-20 bg-surface-strong" />
        <div className="flex flex-col gap-6 border-t border-line pt-6">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-4 md:gap-6">
              <div className="aspect-product w-24 shrink-0 bg-surface-strong md:w-32" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-4 w-1/2 bg-surface-strong" />
                <div className="h-4 w-1/4 bg-surface-strong" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="h-72 bg-surface lg:col-span-4" />
    </div>
  );
}
