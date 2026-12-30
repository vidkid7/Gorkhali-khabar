"use client";

import Script from "next/script";
import { useEffect, useRef, useSyncExternalStore } from "react";

export function MgidScript() {
  return <Script src="https://jsc.mgid.com/site/144781.js" async crossOrigin="anonymous" />;
}

declare global {
  interface Window {
    _mgq?: string[][];
  }
}

const sidebarQuery = "(min-width: 64rem)";

function subscribeToSidebar(onChange: () => void) {
  const media = window.matchMedia(sidebarQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function MgidSidebar({ desktopOnly = false }: { desktopOnly?: boolean }) {
  const desktop = useSyncExternalStore(
    subscribeToSidebar,
    () => window.matchMedia(sidebarQuery).matches,
    () => null,
  );
  if (desktop === null || (desktopOnly && !desktop)) return null;
  const id = desktop ? "2192013" : "2191777";
  return <MgidWidget key={id} id={id} />;
}

export function MgidWidget({ id }: { id: "2191730" | "2191757" | "2191764" | "2191777" | "2192013" }) {
  const requested = useRef(false);
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    (window._mgq ??= []).push(["_mgc.load"]);
  }, []);

  return (
    <div
      data-type="_mgwidget"
      data-widget-id={id}
      className="w-full min-w-0 max-w-full overflow-x-clip not-empty:my-6"
      style={id === "2191730" ? { minHeight: 300 } : undefined}
    />
  );
}
