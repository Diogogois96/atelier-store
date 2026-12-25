"use client";

import { useState } from "react";

// UI only: nothing is sent or stored until a newsletter provider is wired up.
export function NewsletterForm() {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <p role="status" className="mt-10 text-caption">
        Thank you. You&apos;re on the list.
      </p>
    );
  }

  return (
    <form
      className="mx-auto mt-10 flex max-w-md flex-col gap-4 text-left sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
      }}
    >
      <label className="flex-1">
        <span className="sr-only">Email address</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="Email address"
          className="field"
        />
      </label>
      <button type="submit" className="btn btn-primary">
        Subscribe
      </button>
    </form>
  );
}
