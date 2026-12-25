import type { ReactNode } from "react";

type Item = { title: string; content: ReactNode; open?: boolean };

// Native <details> keeps this a server component and works without JS.
export function ProductAccordion({ items }: { items: Item[] }) {
  return (
    <div className="border-b border-line">
      {items.map((item) => (
        <details key={item.title} open={item.open} className="group border-t border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-ui [&::-webkit-details-marker]:hidden">
            {item.title}
            <span
              aria-hidden="true"
              className="relative size-3 before:absolute before:top-1/2 before:left-0 before:h-px before:w-3 before:bg-current after:absolute after:top-0 after:left-1/2 after:h-3 after:w-px after:bg-current after:transition-transform after:duration-300 group-open:after:scale-y-0"
            />
          </summary>
          <div className="pb-6 text-body text-muted">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
