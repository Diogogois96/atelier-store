import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthPage, AuthPanelSkeleton } from "@/components/auth/auth-page";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getCurrentUser, safeNext } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: true },
};

export default function SignInPage(props: PageProps<"/sign-in">) {
  return (
    <AuthPage eyebrow="Account" title="Sign in">
      <Suspense fallback={<AuthPanelSkeleton rows={2} />}>
        <SignInPanel searchParams={props.searchParams} />
      </Suspense>
    </AuthPage>
  );
}

async function SignInPanel({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(params.next) ?? "/account";
  if (await getCurrentUser()) redirect(next);

  return (
    <>
      {params.registered && (
        <p role="status" className="mb-6 border-b border-line pb-4 text-center text-caption">
          Your account is ready. Sign in to continue.
        </p>
      )}
      <SignInForm next={next} />
    </>
  );
}
