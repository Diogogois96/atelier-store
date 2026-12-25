import type { Metadata } from "next";
import { Suspense } from "react";

import {
  AccountHeader,
  AccountPageSkeleton,
  DetailList,
} from "@/components/account/account-section";
import { formatMonthYear } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Personal details",
  robots: { index: false, follow: false },
};

export default function AccountDetailsPage() {
  return (
    <Suspense fallback={<AccountPageSkeleton rows={3} />}>
      <AccountDetails />
    </Suspense>
  );
}

async function AccountDetails() {
  const user = await requireUser("/account/details");

  return (
    <>
      <AccountHeader
        title="Personal details"
        intro="The details we use for your account and correspondence."
      />
      <DetailList
        items={[
          { label: "Name", value: user.name },
          { label: "Email", value: user.email },
          { label: "Member since", value: formatMonthYear(user.memberSince) },
        ]}
      />
    </>
  );
}
