import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthPage, AuthPanelSkeleton } from "@/components/auth/auth-page";
import { getProductSlugs } from "@/lib/products";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

// Every admin page, Server Action and Route Handler calls requireAdmin() itself: a layout
// check would not re-run on navigation and would not protect actions.
export default function AdminPage() {
  return (
    <AuthPage eyebrow="Atelier" title="Admin">
      <Suspense fallback={<AuthPanelSkeleton rows={1} />}>
        <AdminOverview />
      </Suspense>
    </AuthPage>
  );
}

async function AdminOverview() {
  const admin = await requireAdmin();
  const products = await getProductSlugs();

  return (
    <dl className="flex flex-col border-t border-line">
      <div className="flex justify-between gap-4 border-b border-line py-4">
        <dt className="text-micro text-muted uppercase">Signed in as</dt>
        <dd className="text-caption break-all">{admin.email}</dd>
      </div>
      <div className="flex justify-between gap-4 border-b border-line py-4">
        <dt className="text-micro text-muted uppercase">Products in the catalogue</dt>
        <dd className="text-price">{products.length}</dd>
      </div>
    </dl>
  );
}
