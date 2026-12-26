"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { accountLinks } from "@/components/account/account-nav";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { UserIcon } from "@/components/icons";
import { authClient } from "@/lib/auth-client";

// Header account dropdown (a disclosure: a button that shows a panel of links).
// The session is read on the client, so pages keep their static shell; the server still
// checks the session on every account page (requireUser / requireAdmin).
export function AccountMenu() {
  const { data: session, isPending } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const user = session?.user;
  const signInHref =
    pathname && !pathname.startsWith("/sign-") ? `/sign-in?next=${encodeURIComponent(pathname)}` : "/sign-in";

  // Close on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Close on Escape (focus back on the button) and on a click or focus outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onOutside = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, [open]);

  const close = () => setOpen(false);
  const itemClass = "text-ui block py-3 text-muted transition-colors hover:text-ink";

  return (
    <div ref={rootRef} className="relative hidden sm:block">
      <button
        ref={buttonRef}
        type="button"
        className="btn-icon relative"
        aria-label={user ? `Account menu for ${user.name}` : "Account menu"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <UserIcon />
        {/* Signed-in marker. */}
        {user && (
          <span aria-hidden="true" className="absolute top-2.5 right-2.5 size-1.5 rounded-pill bg-ink" />
        )}
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute top-full right-0 z-50 mt-2 w-72 border border-line bg-canvas p-6 shadow-overlay"
      >
        {isPending ? (
          <div aria-busy="true" aria-label="Loading your account" className="flex flex-col gap-3">
            <div className="h-4 w-1/2 animate-pulse bg-surface" />
            <div className="h-4 w-3/4 animate-pulse bg-surface" />
            <div className="mt-3 h-11 animate-pulse bg-surface" />
          </div>
        ) : user ? (
          <>
            <div className="border-b border-line pb-4">
              <p className="text-micro text-muted uppercase">Signed in as</p>
              <p className="mt-1 truncate">{user.name}</p>
              <p className="truncate text-caption text-muted">{user.email}</p>
            </div>
            <ul className="border-b border-line py-2">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={close}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className={`${itemClass} aria-[current=page]:text-ink`}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              {user.role === "admin" && (
                <li>
                  <Link href="/admin" onClick={close} className={itemClass}>
                    Admin
                  </Link>
                </li>
              )}
            </ul>
            <SignOutButton
              className={`${itemClass} w-full cursor-pointer pb-0 text-left disabled:opacity-40`}
            />
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="mb-1 text-caption text-muted">
              Sign in to see your details, or create an account.
            </p>
            <Link href={signInHref} onClick={close} className="btn btn-primary btn-sm btn-block">
              Sign in
            </Link>
            <Link href="/sign-up" onClick={close} className="btn btn-secondary btn-sm btn-block">
              Create account
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

/** Same footprint as the closed menu, for the moment before the URL is known. */
export function AccountMenuFallback() {
  return (
    <div className="relative hidden sm:block">
      <span className="btn-icon" aria-hidden="true">
        <UserIcon />
      </span>
    </div>
  );
}
