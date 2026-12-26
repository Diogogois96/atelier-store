"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";

import { cancelCheckout, clearOrderFromBag } from "@/lib/checkout/actions";

/** Runs a Server Action once after mount (pages can't write cookies or call Stripe on GET). */
function useOnce(run: () => Promise<unknown>) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startTransition(async () => {
      await run();
    });
  }, [run]);
}

/** Takes the paid pieces out of the bag (once per order). */
export function ClearPaidBag({ orderId }: { orderId: string }) {
  useOnce(() => clearOrderFromBag(orderId));
  return null;
}

/** Ends the pending checkout so its reserved stock is released at once. */
export function CancelPendingCheckout({ orderId }: { orderId: string }) {
  useOnce(() => cancelCheckout(orderId));
  return null;
}

const POLL_EVERY_MS = 3_000;
const MAX_POLLS = 10;

/**
 * For "still confirming": re-renders the page every few seconds, which makes the server
 * read the payment state from Stripe again. Once the order is paid the page shows the
 * confirmation instead and this unmounts. Gives up after ~30s and leaves a manual button.
 */
export function PendingPaymentWatcher() {
  const router = useRouter();
  const [polls, setPolls] = useState(0);
  const waiting = polls < MAX_POLLS;

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      router.refresh();
      setPolls((n) => n + 1);
    }, POLL_EVERY_MS);
    return () => clearTimeout(timer);
  }, [polls, waiting, router]);

  return (
    <div className="flex flex-col items-center gap-4">
      <p role="status" aria-live="polite" className="text-caption text-muted">
        {waiting
          ? "Checking your payment automatically…"
          : "This is taking longer than usual. Your pieces stay reserved while we wait."}
      </p>
      <button
        type="button"
        className="btn btn-secondary"
        onClick={() => {
          setPolls(0);
          router.refresh();
        }}
      >
        Check again
      </button>
    </div>
  );
}
