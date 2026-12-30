"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function RefreshNews() {
  const router = useRouter();
  useEffect(() => {
    let due = Date.now() + 30000;
    const refresh = () => {
      if (document.hidden) return;
      due = Date.now() + 30000;
      router.refresh();
      timer = setTimeout(refresh, 30000);
    };
    let timer = setTimeout(refresh, 30000);
    const onVisible = () => {
      if (!document.hidden && Date.now() >= due) {
        clearTimeout(timer);
        refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);
  return null;
}
