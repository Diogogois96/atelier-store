// Mirrors the ProductDetails layout so nothing shifts when the content streams in.
export function ProductDetailsSkeleton() {
  const bar = "animate-pulse bg-surface";

  return (
    <div aria-busy="true" aria-label="Loading product" className="container-page pt-4 pb-section lg:pt-6">
      <div className={`mb-4 h-4 w-56 lg:mb-6 ${bar}`} />

      <div className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-grid">
        <div className="-mx-gutter lg:col-span-7 lg:mx-0">
          <div className="flex gap-1 overflow-hidden lg:grid lg:grid-cols-2 lg:gap-grid">
            <div className={`aspect-product w-[88%] shrink-0 sm:w-[60%] lg:col-span-2 lg:w-auto ${bar}`} />
            <div className={`aspect-product w-[88%] shrink-0 sm:w-[60%] lg:w-auto ${bar}`} />
            <div className={`hidden aspect-product lg:block ${bar}`} />
          </div>
        </div>

        <div className="lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-3">
              <div className={`h-3 w-24 ${bar}`} />
              <div className={`h-10 w-3/4 ${bar}`} />
              <div className={`h-6 w-20 ${bar}`} />
            </div>
            <div className="flex flex-col gap-3 border-t border-line pt-6">
              <div className={`h-4 w-32 ${bar}`} />
              <div className={`h-4 w-20 ${bar}`} />
            </div>
            <div className="flex gap-2">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className={`h-9 w-12 rounded-pill ${bar}`} />
              ))}
            </div>
            <div className={`h-12 w-full ${bar}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
