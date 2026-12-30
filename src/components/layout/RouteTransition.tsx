"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Adds a short content-entry motion after client-side route changes. */
export function RouteTransition() {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;

    const root = document.documentElement;
    root.classList.add("route-transition-in");
    const timer = window.setTimeout(() => root.classList.remove("route-transition-in"), 220);

    return () => {
      window.clearTimeout(timer);
      root.classList.remove("route-transition-in");
    };
  }, [pathname]);

  return null;
}
