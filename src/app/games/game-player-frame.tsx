"use client";

import { useEffect, useRef } from "react";
import type { GameCatalogEntry } from "@/lib/games/catalog";

export function GamePlayerFrame({ game }: { game: GameCatalogEntry }) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    let stopObserving: (() => void) | undefined;
    const resizeToDocument = () => {
      stopObserving?.();
      const document = frame.contentDocument;
      const view = document?.defaultView;
      if (!document || !view) return;

      const updateHeight = () => {
        const root = document.documentElement;
        const overflowingRootHeight = root.scrollHeight > root.clientHeight ? root.scrollHeight : 0;
        const documentHeight = Math.ceil(Math.max(
          document.body?.scrollHeight ?? 0,
          overflowingRootHeight,
        ));
        // The iframe's border-box height must include its two one-pixel borders.
        const height = documentHeight + 2;
        if (height > 0 && Math.abs(frame.getBoundingClientRect().height - height) > 1) {
          frame.style.height = `${height}px`;
        }
      };

      const resizeObserver = typeof view.ResizeObserver === "undefined"
        ? undefined
        : new view.ResizeObserver(updateHeight);
      resizeObserver?.observe(document.documentElement);
      if (document.body) resizeObserver?.observe(document.body);

      const mutationObserver = new view.MutationObserver(updateHeight);
      mutationObserver.observe(document.documentElement, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
      });

      view.addEventListener("resize", updateHeight);
      view.addEventListener("load", updateHeight, true);
      const correctOuterScroll = (focusedElement: Element | null) => {
        if (!focusedElement || document.activeElement !== focusedElement || !focusedElement.matches(":focus-visible")) return;

        const frameRect = frame.getBoundingClientRect();
        const targetRect = focusedElement.getBoundingClientRect();
        const targetTop = frameRect.top + frame.clientTop + targetRect.top;
        const targetBottom = targetTop + targetRect.height;
        const inset = 12;
        const mobileNavigation = window.document.querySelector(".learner-sidebar");
        const navigationTop = mobileNavigation?.getBoundingClientRect().top;
        const viewportBottom = navigationTop && navigationTop > 0
          ? Math.min(window.innerHeight, navigationTop) - inset
          : window.innerHeight - inset;
        let scrollBy = 0;

        if (targetRect.height >= viewportBottom - inset) {
          if (targetTop < inset) scrollBy = targetTop - inset;
          else if (targetBottom > viewportBottom) scrollBy = targetBottom - viewportBottom;
        } else if (targetTop < inset) {
          scrollBy = targetTop - inset;
        } else if (targetBottom > viewportBottom) {
          scrollBy = targetBottom - viewportBottom;
        }

        if (Math.abs(scrollBy) > 1) window.scrollBy({ top: scrollBy, behavior: "instant" });
      };
      const scheduleFocusCorrection = (focusedElement: Element | null) => {
        window.setTimeout(() => {
          window.requestAnimationFrame(() => correctOuterScroll(focusedElement));
        }, 100);
      };
      const keepKeyboardFocusVisible = (event: FocusEvent) => {
        const target = event.target;
        if (target && "nodeType" in target && target.nodeType === 1) {
          scheduleFocusCorrection(target as Element);
        }
      };
      const correctFrameFocus = () => scheduleFocusCorrection(document.activeElement);
      document.addEventListener("focusin", keepKeyboardFocusVisible, true);
      frame.addEventListener("focus", correctFrameFocus, true);
      updateHeight();
      stopObserving = () => {
        resizeObserver?.disconnect();
        mutationObserver.disconnect();
        view.removeEventListener("resize", updateHeight);
        view.removeEventListener("load", updateHeight, true);
        document.removeEventListener("focusin", keepKeyboardFocusVisible, true);
        frame.removeEventListener("focus", correctFrameFocus, true);
      };
    };

    frame.addEventListener("load", resizeToDocument);
    if (frame.contentDocument?.readyState === "complete") resizeToDocument();

    return () => {
      frame.removeEventListener("load", resizeToDocument);
      stopObserving?.();
    };
  }, [game.entryPath]);

  return <section className="game-player" aria-label={`${game.title} player`}>
    <iframe
      ref={frameRef}
      className="game-player-frame"
      title={`${game.title} interactive learning game`}
      src={game.entryPath}
      loading="eager"
      // The supplied games need script execution and same-origin localStorage; these flags do not make public static assets private.
      sandbox="allow-scripts allow-same-origin"
    />
    <a className="game-player-standalone" href={game.entryPath} target="_blank" rel="noreferrer">Open this game in a new tab ↗</a>
    <p className="game-player-note">Game activity may be stored by the game in this browser. RAD Recall does not track its scores or completion.</p>
  </section>;
}
