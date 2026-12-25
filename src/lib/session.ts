// The only place that reads the Better Auth session (Data Access Layer). Pages, Server
// Actions and Route Handlers call these helpers; never `auth.api.getSession` directly.
//
// Under Cache Components a session read is request-time data: call these from a component
// inside <Suspense>, never from a layout (layouts don't re-run on navigation).

import "server-only";

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth, type UserRole } from "@/lib/auth";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  memberSince: Date;
};

function toCurrentUser(user: {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "admin" ? "admin" : "customer",
    // A Date from the database, but a string when read back from the cookie cache.
    memberSince: new Date(user.createdAt),
  } satisfies CurrentUser;
}

/** Session for this request, read once (may come from the 5-minute cookie cache). */
const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** The signed-in user, or null. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  return session ? toCurrentUser(session.user) : null;
}

/**
 * Only same-site paths survive as a post-sign-in destination: "/account" yes;
 * "//evil.com", "/\\evil.com" and "https://evil.com" no.
 */
export function safeNext(value: string | string[] | null | undefined): string | null {
  const next = Array.isArray(value) ? value[0] : value;
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return next;
}

function signInUrl(next: string) {
  return `/sign-in?next=${encodeURIComponent(next)}`;
}

/** The signed-in user; otherwise redirects to sign-in and back to `next` afterwards. */
export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(signInUrl(next));
  return user;
}

/**
 * An admin, checked against the database (not the cookie cache), so a demotion or a
 * revoked session takes effect at once. Non-admins get the not-found UI, which doesn't
 * reveal that the route exists. Call it in every admin page, Server Action and Route Handler.
 */
export async function requireAdmin(next = "/admin"): Promise<CurrentUser> {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  if (!session) redirect(signInUrl(next));
  const user = toCurrentUser(session.user);
  if (user.role !== "admin") notFound();
  return user;
}
