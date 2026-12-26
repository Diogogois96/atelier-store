import { Suspense } from "react";

import { AccountNav, AccountNavLinks } from "@/components/account/account-nav";
import { getCurrentUser } from "@/lib/session";

// Frame for every /account page: section navigation beside (lg) or above the content.
// Not an auth check: layouts don't re-run on navigation, so each page calls requireUser.
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="container-content pt-8 pb-section md:pt-12">
      <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16">
        <aside className="lg:pt-16">
          {/* The Admin link needs the session; until it resolves, the nav renders without it. */}
          <Suspense fallback={<AccountNavLinks pathname={null} />}>
            <AccountNavWithRole />
          </Suspense>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

async function AccountNavWithRole() {
  const user = await getCurrentUser();
  return <AccountNav showAdmin={user?.role === "admin"} />;
}
