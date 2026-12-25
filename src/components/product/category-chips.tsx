"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

type CategoryChipsProps = {
  categories: { slug: string; name: string }[];
  activeCategory?: string;
};

// Category links under a collection header. On small screens the row scrolls sideways,
// so the active chip is scrolled into view; otherwise it could sit off-screen.
export function CategoryChips({ categories, activeCategory }: CategoryChipsProps) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !active || list.scrollWidth <= list.clientWidth) return;
    // Centre the chip by moving only the row (scrollIntoView could move the page too).
    const listBox = list.getBoundingClientRect();
    const chipBox = active.getBoundingClientRect();
    list.scrollLeft += chipBox.left - listBox.left - (listBox.width - chipBox.width) / 2;
  }, [activeCategory]);

  return (
    <nav aria-label="Categories" className="-mx-gutter mb-8 md:mb-10">
      <ul
        ref={listRef}
        className="flex gap-2 overflow-x-auto px-gutter pb-1 md:flex-wrap md:justify-center"
      >
        {categories.map((category) => {
          const active = category.slug === activeCategory;
          return (
            <li key={category.slug} className="shrink-0">
              <Link
                href={`/collections/${category.slug}`}
                aria-current={active ? "page" : undefined}
                className={`chip ${active ? "border-ink" : ""}`}
              >
                {category.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
