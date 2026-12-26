"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";

import { HeartIcon } from "@/components/icons";
import { addToBag } from "@/lib/cart/actions";
import type { BagActionState } from "@/lib/cart/types";
import type { Product } from "@/lib/product-types";

const idle: BagActionState = { status: "idle" };

// "Add to bag" posts to a Server Action, which checks the size and live stock. The
// wishlist and back-in-stock alerts are UI only: not wired to a backend yet.
export function ProductPurchase({ product }: { product: Product }) {
  const soldOut = product.stock.status === "out_of_stock";
  const singleSize = product.sizes.length === 1;

  const [size, setSize] = useState<string | null>(
    singleSize && product.sizes[0].available ? product.sizes[0].label : null,
  );
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [notify, setNotify] = useState(false);
  const [bag, bagAction, pending] = useActionState(addToBag, idle);

  // The last result only counts while the same size is selected.
  const result = bag.status !== "idle" && bag.size === size ? bag : null;
  const added = result?.status === "success";

  function checkSize(event: FormEvent<HTMLFormElement>) {
    if (!size) {
      event.preventDefault();
      setError(true);
    }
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

      <form action={bagAction} onSubmit={checkSize} className="flex gap-2">
        <input type="hidden" name="productId" value={product.id} />
        <input type="hidden" name="size" value={size ?? ""} />
        {soldOut ? (
          <button type="button" className="btn btn-primary flex-1" disabled>
            Sold out
          </button>
        ) : (
          <button type="submit" className="btn btn-primary flex-1" disabled={pending}>
            {pending ? "Adding…" : added ? "Added to bag" : "Add to bag"}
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
      </form>

      {result && (
        <p
          role={result.status === "error" ? "alert" : undefined}
          className={`-mt-3 text-caption ${result.status === "error" ? "text-danger" : "text-muted"}`}
        >
          {result.status === "error" ? result.message : (result.message ?? "Added to your bag.")}{" "}
          {added && (
            <Link href="/bag" className="link-underline text-ink">
              View bag
            </Link>
          )}
        </p>
      )}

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
        {added ? `${product.name}, size ${size}, added to bag. ${result.message ?? ""}` : ""}
      </p>
    </div>
  );
}
