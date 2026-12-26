"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";

import { StockStatus } from "@/components/product/stock-status";
import { removeBagItem, updateBagItem } from "@/lib/cart/actions";
import { MAX_LINE_QUANTITY } from "@/lib/cart/reconcile";
import type { BagActionState, CartLine as CartLineData } from "@/lib/cart/types";
import { formatCents } from "@/lib/format";

const idle: BagActionState = { status: "idle" };

// Quantity and remove controls post to Server Actions, which re-check live stock; the
// page then re-renders with the corrected bag. Plain forms, so they work before hydration.
export function CartLine({ line }: { line: CartLineData }) {
  const [updated, update, updating] = useActionState(updateBagItem, idle);
  const [removed, remove, removing] = useActionState(removeBagItem, idle);
  const pending = updating || removing;

  const unavailable = line.status === "unavailable";
  const atMax = !unavailable && line.quantity >= line.maxQuantity;
  const href = `/products/${line.slug}`;
  const label = line.singleSize ? line.name : `${line.name}, size ${line.size}`;
  const hintId = `bag-hint-${line.productId}-${line.size}`.replace(/\s+/g, "-");

  // Newest message first: an action's answer, else what reconciling did to this line.
  const actionResult = removed.status === "error" ? removed : updated.status !== "idle" ? updated : null;
  const feedback = actionResult
    ? actionResult.message
    : line.status === "limited"
      ? `Only ${line.quantity} available, so we lowered the quantity.`
      : undefined;
  const isError = actionResult?.status === "error";

  const hint = unavailable
    ? undefined
    : atMax
      ? line.maxQuantity >= MAX_LINE_QUANTITY
        ? `Maximum of ${MAX_LINE_QUANTITY} per piece.`
        : "You have all the available stock in your bag."
      : undefined;

  const lineFields = (
    <>
      <input type="hidden" name="productId" value={line.productId} />
      <input type="hidden" name="size" value={line.size} />
    </>
  );

  return (
    <li
      className={`flex gap-4 border-b border-line py-6 transition-opacity md:gap-6 ${pending ? "opacity-60" : ""}`}
      aria-busy={pending}
    >
      <Link href={href} className="block w-24 shrink-0 md:w-32" tabIndex={-1} aria-hidden="true">
        <div className="media-product">
          {line.image && (
            <Image
              src={line.image.src}
              alt=""
              fill
              sizes="(min-width: 768px) 8rem, 6rem"
              className={unavailable ? "opacity-50 grayscale" : undefined}
            />
          )}
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-caption">
              <Link href={href} className="link">
                {line.name}
              </Link>
            </h2>
            <p className="text-caption text-muted">{line.singleSize ? "One size" : `Size ${line.size}`}</p>
            <p className="text-caption text-muted">
              {line.previousPriceCents !== null && (
                <>
                  <s className="text-subtle">
                    <span className="sr-only">Was </span>
                    {formatCents(line.previousPriceCents)}
                  </s>{" "}
                  <span className="sr-only">now </span>
                </>
              )}
              <span className={line.previousPriceCents !== null ? "text-ink" : undefined}>
                {formatCents(line.priceCents)}
              </span>
              {line.quantity > 1 && " each"}
            </p>
            {line.previousPriceCents !== null && (
              <p className="text-caption text-sale">
                Price {line.priceCents < line.previousPriceCents ? "lowered" : "updated"} since you added it
              </p>
            )}
          </div>
          <p className={`text-price shrink-0 ${unavailable ? "text-subtle line-through" : ""}`}>
            {formatCents(unavailable ? line.priceCents : line.lineTotalCents)}
          </p>
        </div>

        {unavailable ? (
          <StockStatus stock={{ status: "out_of_stock" }} />
        ) : (
          line.lowStock !== null && <StockStatus stock={{ status: "low_stock", quantity: line.lowStock }} />
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          {unavailable ? (
            <p className="text-caption text-muted">Not included in your subtotal.</p>
          ) : (
            <form action={update} className="flex items-center border border-line">
              {lineFields}
              <button
                type="submit"
                name="quantity"
                value={line.quantity - 1}
                className="btn-icon disabled:cursor-not-allowed disabled:opacity-30"
                disabled={pending || line.quantity <= 1}
                aria-label={`Decrease quantity of ${label}`}
              >
                <span aria-hidden="true" className="text-lead leading-none">
                  −
                </span>
              </button>
              <output
                className="min-w-8 text-center text-caption tabular-nums"
                aria-label={`Quantity of ${label}`}
              >
                {line.quantity}
              </output>
              <button
                type="submit"
                name="quantity"
                value={line.quantity + 1}
                className="btn-icon disabled:cursor-not-allowed disabled:opacity-30"
                disabled={pending || atMax}
                aria-label={`Increase quantity of ${label}`}
                aria-describedby={hint ? hintId : undefined}
              >
                <span aria-hidden="true" className="text-lead leading-none">
                  +
                </span>
              </button>
            </form>
          )}

          <form action={remove}>
            {lineFields}
            <button
              type="submit"
              className="btn btn-ghost text-micro"
              disabled={pending}
              aria-label={`Remove ${label} from bag`}
            >
              Remove
            </button>
          </form>
        </div>

        {hint && !feedback && (
          <p id={hintId} className="text-caption text-muted">
            {hint}
          </p>
        )}
        {feedback && (
          <p role={isError ? "alert" : "status"} className={`text-caption ${isError ? "text-danger" : "text-sale"}`}>
            {feedback}
          </p>
        )}
      </div>
    </li>
  );
}
