import type { Metadata } from "next";
import { Suspense } from "react";

import { BagContents, BagContentsSkeleton } from "@/components/cart/bag-contents";

export const metadata: Metadata = {
  title: "Shopping bag",
  robots: { index: false, follow: false },
};

// The heading is part of the static shell; the bag itself depends on the visitor's cookie.
export default function BagPage() {
  return (
    <div className="container-page pt-4 pb-section lg:pt-6">
      <header className="mb-8 flex flex-col items-center gap-3 pt-6 text-center md:mb-12 md:pt-10">
        <p className="text-eyebrow text-muted">Your selection</p>
        <h1 className="heading-title">Shopping Bag</h1>
      </header>
      <Suspense fallback={<BagContentsSkeleton />}>
        <BagContents />
      </Suspense>
    </div>
  );
}
