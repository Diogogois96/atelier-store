import Form from "next/form";
import Link from "next/link";

import { CloseIcon, SearchIcon } from "@/components/icons";

// GET form to /search: works before hydration, and `next/form` turns submits into
// client navigations. Keyed by the query so back/forward shows the right value.
export function SearchForm({ query = "" }: { query?: string }) {
  return (
    <Form
      key={query}
      action="/search"
      role="search"
      className="mx-auto mb-8 flex w-full max-w-xl items-center gap-2 md:mb-10"
    >
      <label className="relative flex-1">
        <span className="sr-only">Search the collection</span>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-0 size-5 -translate-y-1/2" />
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search for coats, leather, ivory…"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={64}
          // Arriving from the header icon with nothing typed yet: ready to type.
          autoFocus={!query}
          className="field pr-10 pl-8 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <Link
            href="/search"
            className="btn-icon absolute top-1/2 right-0 -translate-y-1/2"
            aria-label="Clear search"
          >
            <CloseIcon />
          </Link>
        )}
      </label>
      <button type="submit" className="btn btn-primary btn-sm">
        Search
      </button>
    </Form>
  );
}

// Same footprint as SearchForm, for the loading state.
export function SearchFormSkeleton() {
  return (
    <div className="mx-auto mb-8 flex w-full max-w-xl items-center gap-2 md:mb-10">
      <div className="h-12 flex-1 border-b border-line" />
      <div className="h-11 w-24 animate-pulse bg-surface" />
    </div>
  );
}
