"use client";

import Link from "next/link";
import Image from "next/image";

import "./dashboard-glass.css";
import "../ui/glass-primitives.css";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type NavSection = "dashboard" | "practice" | "mock-exams" | "games";
export type ThemeMode = "dark" | "light";
export type PreviewRoute =
  | NavSection
  | "meet-the-hand"
  | "practice-results"
  | "profile"
  | "exports";

export type LearnerProfileSummary = {
  firstName: string;
  lastName?: string;
  activeModality: string;
};

const NAV_ITEMS: { id: NavSection; href: string; label: string }[] = [
  { id: "dashboard", href: "/dashboard", label: "Dashboard" },
  { id: "practice", href: "/practice", label: "Practice" },
  { id: "mock-exams", href: "/mock-exams", label: "Mock Exams" },
  { id: "games", href: "/games", label: "Games" },
];

function NavIcon({ id }: { id: NavSection }) {
  switch (id) {
    case "dashboard":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "practice":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case "mock-exams":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <path d="M12 17h.01" />
        </svg>
      );
    case "games":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="6" y1="11" x2="10" y2="11" />
          <line x1="8" y1="9" x2="8" y2="13" />
          <line x1="15" y1="12" x2="15.01" y2="12" />
          <line x1="18" y1="10" x2="18.01" y2="10" />
          <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
        </svg>
      );
  }
}

function ThemeIcon({ theme }: { theme: ThemeMode }) {
  if (theme === "dark") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

const THEME_STORAGE_KEY = "rad-recall-dashboard-theme";

export function DashboardShell({
  children,
  active,
  breadcrumbLabel,
  variant = "default",
  topbarRight,
  themeBootstrap,
  userProfile,
  brandAccessibleName = "RAD Recall dashboard",
}: {
  children: ReactNode;
  active: NavSection;
  breadcrumbLabel?: string;
  variant?: "default" | "dashboard";
  topbarRight?: ReactNode;
  themeBootstrap?: ReactNode;
  userProfile?: LearnerProfileSummary;
  brandAccessibleName?: string;
}) {
  const [isMobile, setIsMobile] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const sidebarRef = useRef<HTMLElement>(null);
  const brandLinkRef = useRef<HTMLAnchorElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasDrawerOpenRef = useRef(false);
  const restoreFocusOnCloseRef = useRef(true);
  const pendingDesktopFocusRef = useRef(false);
  const pendingMobileFocusRef = useRef(false);

  const explicitTheme = useRef(false);
  useLayoutEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: light)");
    const sync = () => {
      let saved: string | null = null;
      try { saved = window.localStorage.getItem(THEME_STORAGE_KEY); } catch { /* OS fallback */ }
      explicitTheme.current = saved === "dark" || saved === "light";
      setTheme(explicitTheme.current ? saved as ThemeMode : media?.matches ? "light" : "dark");
    };
    sync();
    const onOS = () => { if (!explicitTheme.current) setTheme(media?.matches ? "light" : "dark"); };
    media?.addEventListener("change", onOS);
    window.addEventListener("storage", sync);
    return () => { media?.removeEventListener("change", onOS); window.removeEventListener("storage", sync); };
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    explicitTheme.current = true;
    try { window.localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* Keep the current choice in memory. */ }
    setTheme(next);
  };

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mediaQuery = window.matchMedia("(max-width: 760px)");

    const syncViewport = (event?: MediaQueryListEvent) => {
      const mobileNow = event ? event.matches : mediaQuery.matches;
      setIsMobile(mobileNow);
      if (mobileNow && sidebarRef.current?.contains(document.activeElement)) {
        pendingMobileFocusRef.current = true;
      }
      if (!mobileNow) {
        const activeEl = document.activeElement;
        if (
          // CSS may hide/blur the close control before the media event fires.
          wasDrawerOpenRef.current ||
          (activeEl !== null &&
            (activeEl === closeButtonRef.current || activeEl === menuButtonRef.current))
        ) {
          pendingDesktopFocusRef.current = true;
        }
        restoreFocusOnCloseRef.current = false;
        setMobileMenuOpen(false);
      }
    };

    syncViewport();
    mediaQuery.addEventListener("change", syncViewport);
    return () => mediaQuery.removeEventListener("change", syncViewport);
  }, []);

  const closeMenu = useCallback((restoreFocus = true) => {
    restoreFocusOnCloseRef.current = restoreFocus;
    setMobileMenuOpen(false);
  }, []);

  const drawerOpenOnMobile = isMobile && mobileMenuOpen;
  const drawerClosedOnMobile = isMobile && !mobileMenuOpen;

  useLayoutEffect(() => {
    if (drawerOpenOnMobile) {
      wasDrawerOpenRef.current = true;
      closeButtonRef.current?.focus({ preventScroll: true });
      return;
    }

    if (wasDrawerOpenRef.current) {
      wasDrawerOpenRef.current = false;
      if (isMobile && restoreFocusOnCloseRef.current) {
        menuButtonRef.current?.focus();
      }
    }

    if (isMobile && pendingMobileFocusRef.current) {
      pendingMobileFocusRef.current = false;
      menuButtonRef.current?.focus({ preventScroll: true });
    }

    if (!isMobile && pendingDesktopFocusRef.current) {
      pendingDesktopFocusRef.current = false;
      const fallbackTarget =
        sidebarRef.current?.querySelector<HTMLElement>('a.side-link[aria-current="page"]') ??
        sidebarRef.current?.querySelector<HTMLElement>("a.side-link") ??
        brandLinkRef.current;
      fallbackTarget?.focus();
    }
  }, [drawerOpenOnMobile, isMobile]);

  useEffect(() => {
    if (!drawerOpenOnMobile) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevDocOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevDocOverflow;
    };
  }, [drawerOpenOnMobile]);

  useEffect(() => {
    if (!drawerOpenOnMobile) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
        return;
      }

      if (event.key !== "Tab" || !sidebarRef.current) return;
      const focusables = Array.from(
        sidebarRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey) {
        if (activeElement === first || !sidebarRef.current.contains(activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (activeElement === last || !sidebarRef.current.contains(activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [closeMenu, drawerOpenOnMobile]);

  const handleLinkClick = () => closeMenu(true);

  const activeItem = NAV_ITEMS.find((item) => item.id === active) ?? NAV_ITEMS[0];
  const initials = userProfile
    ? `${userProfile.firstName.slice(0, 1)}${userProfile.lastName?.slice(0, 1) ?? ""}`.toUpperCase()
    : "";

  return (
    <div
      className={`dashboard-glass learner-app${variant === "dashboard" ? " learner-app-dashboard" : ""}`}
      suppressHydrationWarning
      data-theme={theme}
    >
      {themeBootstrap}
      <div className="learner-ambient-bg" aria-hidden="true">
        <Image unoptimized src="/assets/dashboard/backdrop-dark.jpg" width={1440} height={900} alt="" className="ambient-xray-img ambient-xray-dark" />
        <Image unoptimized src="/assets/dashboard/backdrop-light.jpg" width={1440} height={900} alt="" className="ambient-xray-img ambient-xray-light" />
        <span className="ambient-xray-veil" />
        <span className="ambient-orb ambient-orb-one" />
        <span className="ambient-orb ambient-orb-two" />
        <span className="ambient-arch" />
      </div>
      <div className="learner-glass-frame">
      {drawerOpenOnMobile && (
        <button
          type="button"
          tabIndex={-1}
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => closeMenu(true)}
        />
      )}

        <aside
          ref={sidebarRef}
          id="learner-navigation"
          className={`learner-sidebar${drawerOpenOnMobile ? " sidebar-open" : ""}`}
          role={drawerOpenOnMobile ? "dialog" : undefined}
          aria-modal={drawerOpenOnMobile ? true : undefined}
          aria-label="Main navigation"
          aria-hidden={drawerClosedOnMobile ? true : undefined}
          inert={drawerClosedOnMobile ? true : undefined}
        >
        <div className="sidebar-brand-row">
          <Link prefetch={false}
            ref={brandLinkRef}
            className="brand-mark"
            href="/dashboard"
            aria-label={brandAccessibleName}
            tabIndex={drawerClosedOnMobile ? -1 : undefined}
            onClick={() => handleLinkClick()}
          >
            <span className="brand-mark-badge" aria-hidden="true"><Image unoptimized src="/assets/dashboard/rad-dash-icon.png" width={1254} height={1254} alt="" className="brand-mark-img" /></span>
            <span className="brand-copy">
              <strong>
                RAD<span>RECALL</span>
              </strong>
              <small>RADIOGRAPHY PREP</small>
            </span>
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            className="mobile-drawer-close icon-quiet"
            aria-label="Close navigation menu"
            tabIndex={drawerClosedOnMobile ? -1 : undefined}
            onClick={() => closeMenu(true)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <p className="nav-caption">STUDY SPACE</p>
        <nav className="side-nav">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <Link prefetch={false}
                className={`side-link${isActive ? " side-link-active" : ""}`}
                href={item.href}
                key={item.href}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                tabIndex={drawerClosedOnMobile ? -1 : undefined}
                onClick={() => handleLinkClick()}
              >
                <span className="side-icon" aria-hidden="true">
                  <NavIcon id={item.id} />
                </span>
                <span className="side-link-label">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-spacer" />
        {userProfile && (
          <Link prefetch={false}
            href="/profile"
            className="sidebar-user"
            tabIndex={drawerClosedOnMobile ? -1 : undefined}
            onClick={() => handleLinkClick()}
          >
            <span className="avatar-initials" aria-hidden="true">
              {initials}
            </span>
            <span className="sidebar-user-text">
              <strong>
                {userProfile.firstName}
                {userProfile.lastName ? ` ${userProfile.lastName}` : ""}
              </strong>
              <span>{userProfile.activeModality}</span>
            </span>
          </Link>
        )}
        <div className="sidebar-note">
          <span className="sidebar-note-rivet" aria-hidden="true" />
          <span>Study at your pace</span>
        </div>
      </aside>
      <div
        className="learner-main"
        aria-hidden={drawerOpenOnMobile ? true : undefined}
        inert={drawerOpenOnMobile ? true : undefined}
      >
        <a className="shell-skip-link" href="#learner-main-content">Skip to main content</a>
        <header className="topbar">
          <button
            ref={menuButtonRef}
            type="button"
            className="mobile-menu-button icon-quiet"
            aria-label={drawerOpenOnMobile ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={drawerOpenOnMobile}
            aria-controls="learner-navigation"
            onClick={() => {
              if (drawerOpenOnMobile) {
                closeMenu(true);
              } else {
                restoreFocusOnCloseRef.current = true;
                setMobileMenuOpen(true);
              }
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="topbar-location">
            <span className="topbar-muted">STUDY SPACE</span>
            <span className="topbar-separator" aria-hidden="true">/</span>
            <strong>{breadcrumbLabel ?? activeItem.label}</strong>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="theme-toggle-button"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "light"}
              onClick={toggleTheme}
            >
              <span className="theme-switch-well" aria-hidden="true"><span className={`theme-switch-thumb${theme === "light" ? " is-light" : ""}`}><ThemeIcon theme={theme} /></span></span>
              <span className="theme-toggle-label">
                {theme === "dark" ? "Dark" : "Light"}
              </span>
            </button>
            {topbarRight ?? (
              <span className="prototype-pill">YOUR STUDY SPACE</span>
            )}
          </div>
        </header>
        <main id="learner-main-content" tabIndex={-1} className="learner-content">{children}</main>
      </div>
      </div>
    </div>
  );
}

export function ArrowMark() {
  return <span aria-hidden="true">↗</span>;
}
