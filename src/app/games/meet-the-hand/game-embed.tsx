"use client";

import { useEffect, useRef, useState } from "react";

export function MeetTheHandEmbed() {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    let stopObserving: (() => void) | undefined;
    const sizeToContent = () => {
      stopObserving?.();
      const document = frame.contentDocument;
      const view = document?.defaultView;
      if (!document || !view) return;

      const updateHeight = () => {
        const root = document.documentElement;
        const overflowingRootHeight = root.scrollHeight > root.clientHeight
          ? root.scrollHeight : 0;
        const height = Math.ceil(Math.max(
          document.body?.scrollHeight ?? 0,
          overflowingRootHeight,
        ));
        if (height > 0 && (frame.clientHeight < height || Math.abs(frame.getBoundingClientRect().height - height) > 1)) {
          frame.style.height = `${height}px`;
        }
      };

      const resizeObserver = typeof view.ResizeObserver === "undefined"
        ? undefined : new view.ResizeObserver(updateHeight);
      resizeObserver?.observe(document.documentElement);
      if (document.body) resizeObserver?.observe(document.body);
      const mutationObserver = new view.MutationObserver(updateHeight);
      mutationObserver.observe(document.documentElement, {
        attributes: true, childList: true, characterData: true, subtree: true,
      });
      view.addEventListener("resize", updateHeight);
      view.addEventListener("load", updateHeight, true);
      updateHeight();
      stopObserving = () => {
        resizeObserver?.disconnect();
        mutationObserver.disconnect();
        view.removeEventListener("resize", updateHeight);
        view.removeEventListener("load", updateHeight, true);
      };
    };

    frame.addEventListener("load", sizeToContent);
    if (frame.contentDocument?.readyState === "complete") {
      sizeToContent();
      setLoaded(true);
    }
    return () => {
      frame.removeEventListener("load", sizeToContent);
      stopObserving?.();
    };
  }, []);
  if (failed) {
    return <section className="game-load-error" role="alert"><h2>Game unavailable</h2><p>This game couldn’t load right now. Return to Games and try again.</p><button className="button button-secondary" onClick={() => { setFailed(false); setLoaded(false); }}>Try again</button></section>;
  }
  return <div className="game-frame-wrap">
    {!loaded && <p className="game-loading" role="status">Loading Meet the Hand…</p>}
    <iframe ref={frameRef} title="Meet the Hand interactive anatomy game" src="/games/meet-the-hand.html" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} className="game-frame" allow="fullscreen" />
  </div>;
}
