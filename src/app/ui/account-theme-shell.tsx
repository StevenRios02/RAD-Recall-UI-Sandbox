"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DashboardThemeBootstrap } from "@/app/dashboard/dashboard-theme-bootstrap";
import "@/app/dashboard/dashboard-glass.css";
import "./glass-primitives.css";
import "./account-theme.css";

type ThemeMode = "dark" | "light";
const THEME_STORAGE_KEY = "rad-recall-dashboard-theme";

function readTheme(media?: MediaQueryList): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Keep the operating-system preference when storage is unavailable.
  }
  return media?.matches ? "light" : "dark";
}

export default function AccountThemeShell({
  children,
  authenticated = false,
}: {
  children: ReactNode;
  /** Authenticated account pages send the logo to the dashboard; public pages keep "/". */
  authenticated?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<ThemeMode>("dark");

  useLayoutEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: light)");
    const sync = () => {
      const next = readTheme(media);
      if (rootRef.current) rootRef.current.dataset.theme = next;
      setTheme(next);
    };
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === THEME_STORAGE_KEY) sync();
    };
    const onOS = () => {
      try {
        if (window.localStorage.getItem(THEME_STORAGE_KEY) === "dark" ||
            window.localStorage.getItem(THEME_STORAGE_KEY) === "light") return;
      } catch {
        // Follow the operating-system setting when storage is blocked.
      }
      sync();
    };
    media?.addEventListener("change", onOS);
    window.addEventListener("storage", onStorage);
    return () => {
      media?.removeEventListener("change", onOS);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function toggleTheme() {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // The current page still follows the user's selection in memory.
    }
    if (rootRef.current) rootRef.current.dataset.theme = next;
    setTheme(next);
  }

  return (
    <div
      ref={rootRef}
      className="dashboard-glass account-theme-shell"
      data-theme="dark"
      suppressHydrationWarning
    >
      <DashboardThemeBootstrap />
      <div className="learner-ambient-bg" aria-hidden="true">
        <Image unoptimized src="/assets/dashboard/backdrop-dark.jpg" width={1440} height={900} alt="" className="ambient-xray-img ambient-xray-dark" />
        <Image unoptimized src="/assets/dashboard/backdrop-light.jpg" width={1440} height={900} alt="" className="ambient-xray-img ambient-xray-light" />
        <span className="ambient-xray-veil" />
        <span className="ambient-orb ambient-orb-one" />
        <span className="ambient-orb ambient-orb-two" />
      </div>
      <header className="account-shell-header">
        <Link
          className="account-brand"
          href={authenticated ? "/dashboard" : "/"}
          aria-label={authenticated ? "RAD Recall dashboard" : "RAD Recall home"}
        >
          <Image unoptimized src="/assets/dashboard/rad-dash-icon.png" width={1254} height={1254} alt="" />
          <span><strong>RAD<span>RECALL</span></strong><small>REGISTRY STUDY SPACE</small></span>
        </Link>
        <button
          type="button"
          className="account-theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          aria-pressed={theme === "light"}
        >
          <span aria-hidden="true">{theme === "dark" ? "☼" : "☾"}</span>
          {theme === "dark" ? "Light theme" : "Dark theme"}
        </button>
      </header>
      <div className="account-shell-content">{children}</div>
    </div>
  );
}
