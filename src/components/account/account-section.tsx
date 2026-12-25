import type { ReactNode } from "react";

type AccountHeaderProps = { eyebrow?: string; title: string; intro?: ReactNode };

// Left-aligned page header for the account pages.
export function AccountHeader({ eyebrow = "My account", title, intro }: AccountHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-3 md:mb-10">
      <p className="text-eyebrow text-muted">{eyebrow}</p>
      <h1 className="heading-title">{title}</h1>
      {intro && <p className="max-w-prose text-muted">{intro}</p>}
    </header>
  );
}

/** Label/value rows with hairlines, as on the product details. */
export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="border-t border-line">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col gap-1 border-b border-line py-4 sm:flex-row sm:items-baseline sm:gap-6"
        >
          <dt className="text-micro text-muted uppercase sm:w-40 sm:shrink-0">{item.label}</dt>
          <dd className="min-w-0 break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Mirrors the header and rows while the session is read.
export function AccountPageSkeleton({ rows = 3 }: { rows?: number }) {
  const bar = "animate-pulse bg-surface";
  return (
    <div aria-busy="true" aria-label="Loading your account">
      <div className="mb-8 flex flex-col gap-3 md:mb-10">
        <div className={`h-3 w-24 ${bar}`} />
        <div className={`h-10 w-64 max-w-full ${bar}`} />
      </div>
      <div className="border-t border-line">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="border-b border-line py-4">
            <div className={`h-5 w-2/3 ${bar}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
