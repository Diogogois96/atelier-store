import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthPage, AuthPanelSkeleton } from "@/components/auth/auth-page";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: true },
};

export default function SignUpPage() {
  return (
    <AuthPage
      eyebrow="Account"
      title="Create an account"
      intro="Save your details for a faster visit next time."
    >
      <Suspense fallback={<AuthPanelSkeleton rows={3} />}>
        <SignUpPanel />
      </Suspense>
    </AuthPage>
  );
}

async function SignUpPanel() {
  if (await getCurrentUser()) redirect("/account");
  return <SignUpForm />;
}
