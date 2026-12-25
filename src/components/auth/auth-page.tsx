import type { ReactNode } from "react";

type AuthPageProps = { eyebrow: string; title: string; intro?: string; children: ReactNode };

// Centred frame shared by the sign-in, sign-up, account and admin pages.
export function AuthPage({ eyebrow, title, intro, children }: AuthPageProps) {
  return (
    <div className="section container-prose">
      <header className="mb-10 flex flex-col items-center gap-3 text-center">
        <p className="text-eyebrow text-muted">{eyebrow}</p>
        <h1 className="heading-title">{title}</h1>
        {intro && <p className="max-w-md text-muted">{intro}</p>}
      </header>
      <div className="mx-auto w-full max-w-sm">{children}</div>
    </div>
  );
}

// Holds the space of a form or panel while the session is read.
export function AuthPanelSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 animate-pulse bg-surface" />
      ))}
      <div className="h-12 animate-pulse bg-surface-strong" />
    </div>
  );
}
