"use client";

import { useState } from "react";

import { authClient } from "@/lib/auth-client";

// Signs out through the auth client, then does a full page load of the homepage. A client
// navigation would keep in-memory state from the old session: useSession() updates only
// after a deferred refetch, so the header showed the old user for a moment, and the router
// cache could still hold signed-in pages. A full load drops all of it at once.
export function SignOutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setPending(false);
      return;
    }
    window.location.assign("/");
  }

  return (
    <button type="button" onClick={signOut} disabled={pending} aria-busy={pending} className={className}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
