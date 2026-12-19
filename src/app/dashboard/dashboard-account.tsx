"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import LogoutButton from "./logout-button";

export function DashboardAccount({ profile }: { profile: { firstName: string; activeModality: string } }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="account-control">
      <Link
        className="welcome-chip"
        href="/profile"
        prefetch={false}
        aria-label="Open profile"
      >
        <span>{profile.firstName.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>{profile.firstName}</strong>
          <small>{profile.activeModality}</small>
        </div>
      </Link>
      <button
        ref={triggerRef}
        type="button"
        className="account-menu-trigger"
        aria-label="Account options"
        title="Account options"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span aria-hidden="true">⌄</span>
      </button>
      <nav
        id={menuId}
        className="account-menu"
        aria-label="Account options"
        data-open={open ? "true" : "false"}
      >
        <Link href="/profile" prefetch={false} onClick={() => setOpen(false)}>
          Edit account
        </Link>
        <LogoutButton />
      </nav>
    </div>
  );
}
