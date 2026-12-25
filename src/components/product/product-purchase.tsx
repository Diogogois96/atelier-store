"use client";

import { useState } from "react";

import { HeartIcon } from "@/components/icons";
import type { Product } from "@/lib/product-types";

// UI only: the bag, wishlist and back-in-stock alerts aren't wired to a backend yet.
export function ProductPurchase({ product }: { product: Product }) {
  const soldOut = product.stock.status === "out_of_stock";
  const singleSize = product.sizes.length === 1;

  const [size, setSize] = useState<string | null>(
    singleSize && product.sizes[0].available ? product.sizes[0].label : null,
  );
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notify, setNotify] = useState(false);

  function addToBag() {
    if (!size) {
      setError(true);
      return;
    }
    setAdded(true);
  }

  return (
    <div className="flex flex-col gap-6">
      {!singleSize && (
        <fieldset>
          <div className="flex items-center justify-between">
            <legend className="text-ui">
              Size{size && <span className="ml-2 text-muted normal-case">{size}</span>}
            </legend>
            <button type="button" className="link-underline text-caption">
              Size guide
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.sizes.map((option) => (
              <label
                key={option.label}
                className="chip min-w-12 cursor-pointer justify-center has-checked:border-ink has-checked:bg-ink has-checked:text-inverse has-disabled:cursor-not-allowed has-disabled:text-subtle has-disabled:line-through has-disabled:hover:border-line has-focus-visible:outline has-focus-visible:outline-offset-2"
              >
                <input
                  type="radio"
                  name="size"
                  value={option.label}
                  className="sr-only"
                  disabled={!option.available}
                  checked={size === option.label}
                  onChange={() => {
                    setSize(option.label);
                    setError(false);
                    setAdded(false);
                  }}
                />
                <span>{option.label}</span>
                {!option.available && <span className="sr-only">, unavailable</span>}
              </label>
            ))}
          </div>
          {error && (
            <p role="alert" className="mt-3 text-caption text-danger">
              Please select a size.
            </p>
          )}
        </fieldset>
      )}

      <div className="flex gap-2">
        {soldOut ? (
          <button type="button" className="btn btn-primary flex-1" disabled>
            Sold out
          </button>
        ) : (
          <button type="button" className="btn btn-primary flex-1" onClick={addToBag}>
            {added ? "Added to bag" : "Add to bag"}
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary w-12 shrink-0 px-0"
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => setSaved((v) => !v)}
        >
          <HeartIcon className={`size-5 ${saved ? "fill-current" : ""}`} />
        </button>
      </div>

      {soldOut && (
        <button
          type="button"
          className="btn btn-secondary btn-block"
          onClick={() => setNotify(true)}
          disabled={notify}
        >
          {notify ? "We'll email you when it's back" : "Notify me when available"}
        </button>
      )}

      <p role="status" className="sr-only">
        {added ? `${product.name}, size ${size}, added to bag.` : ""}
      </p>
    </div>
  );
}
