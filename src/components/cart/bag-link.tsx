import Link from "next/link";

import { BagIcon } from "@/components/icons";
import { readCartItems } from "@/lib/cart/cart";
import { countItems } from "@/lib/cart/reconcile";

function itemsLabel(count: number) {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

/** Header bag link without a count: the static shell and the Suspense fallback. */
export function BagLinkFallback() {
  return (
    <Link href="/bag" className="btn-icon relative" aria-label="Shopping bag">
      <BagIcon />
    </Link>
  );
}

/**
 * Counts what the cookie holds, without a database read: the count can be briefly
 * higher than the bag if stock dropped; /bag and the next change correct it.
 */
export async function BagLink() {
  const count = countItems(await readCartItems());
  return (
    <Link href="/bag" className="btn-icon relative" aria-label={`Shopping bag, ${itemsLabel(count)}`}>
      <BagIcon />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1.5 right-1 flex min-w-4 items-center justify-center rounded-pill bg-ink px-1 text-[0.625rem] leading-4 text-inverse"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
