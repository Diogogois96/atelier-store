"use client";

import { useActionState } from "react";

import { subscribeToNewsletter, type NewsletterState } from "@/components/home/newsletter-actions";

const initialState: NewsletterState = { status: "idle" };

// Posts to a Server Action: the email never ends up in the URL, even before hydration.
export function NewsletterForm() {
  const [state, formAction, pending] = useActionState(subscribeToNewsletter, initialState);

  if (state.status === "success") {
    return (
      <p role="status" className="mt-10 text-caption">
        Thank you. You&apos;re on the list.
      </p>
    );
  }

  const error = state.status === "error" ? state.message : null;

  return (
    <form
      action={formAction}
      className="mx-auto mt-10 flex max-w-md flex-col gap-4 text-left sm:flex-row sm:flex-wrap sm:items-end"
    >
      <label className="flex-1">
        <span className="sr-only">Email address</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="Email address"
          defaultValue={state.status === "error" ? state.email : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "newsletter-error" : undefined}
          className="field"
        />
      </label>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Subscribing…" : "Subscribe"}
      </button>
      {error && (
        <p id="newsletter-error" role="alert" className="text-caption text-danger sm:basis-full">
          {error}
        </p>
      )}
    </form>
  );
}
