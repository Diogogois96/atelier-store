"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { CloseIcon, MenuIcon } from "@/components/icons";
import type { NavLink } from "@/lib/sample-data";

export function MobileMenu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="btn-icon -ml-3"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 h-[calc(100dvh-var(--spacing-header))] overflow-y-auto border-t border-line bg-canvas"
      >
        <nav aria-label="Mobile" className="container-page py-8">
          <ul className="flex flex-col">
            {links.map((link) => (
              <li key={link.href} className="border-b border-line">
                <Link
                  href={link.href}
                  className="heading-title block py-5"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-10 flex flex-col gap-4">
            <li>
              <Link href="/account" className="text-ui link" onClick={() => setOpen(false)}>
                Account
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="text-ui link" onClick={() => setOpen(false)}>
                Wishlist
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-ui link" onClick={() => setOpen(false)}>
                Client Services
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
