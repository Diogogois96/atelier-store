"use client";

import { startTransition, useEffect, useRef, useState } from "react";

import { CloseIcon } from "@/components/icons";
import { syncBag } from "@/lib/cart/actions";
import type { CartAdjustment } from "@/lib/cart/types";

/**
 * Pages can't write cookies, so when /bag finds the stored bag out of step with stock
 * it asks a Server Action to save the corrected bag. That keeps the header count right
 * and leaves a note of what changed. Rendered in a fixed spot so the note survives the
 * re-render that follows.
 */
export function BagSync({ needsSync }: { needsSync: boolean }) {
  const [notes, setNotes] = useState<CartAdjustment[]>([]);
  const started = useRef(false);

  useEffect(() => {
    if (!needsSync || started.current) return;
    started.current = true;
    startTransition(async () => {
      const adjustments = await syncBag();
      if (adjustments.length > 0) setNotes(adjustments);
    });
  }, [needsSync]);

  return (
    <div role="status" aria-live="polite">
      {notes.length > 0 && (
        <div className="mb-8 flex items-start justify-between gap-4 border border-line p-4 md:p-5">
          <div className="flex flex-col gap-1.5">
            <p className="text-ui">Your bag has been updated</p>
            <ul className="flex flex-col gap-1 text-caption text-muted">
              {notes.map((note) => (
                <li key={note.message}>{note.message}</li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            className="btn-icon -m-2.5 shrink-0"
            aria-label="Dismiss"
            onClick={() => setNotes([])}
          >
            <CloseIcon />
          </button>
        </div>
      )}
    </div>
  );
}
