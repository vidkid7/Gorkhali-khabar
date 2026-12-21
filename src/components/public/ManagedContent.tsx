"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/contexts/LanguageContext";
import { isPublicContentPath } from "@/lib/content-placement";

type PublishedContent = { slug: string; title: string; title_en: string | null; body: string; body_en: string | null; placement: string | null };

const ManagedContentContext = createContext<PublishedContent[]>([]);

export function ManagedContentProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [loaded, setLoaded] = useState<{ path: string; entries: PublishedContent[] } | null>(null);

  useEffect(() => {
    if (!pathname || !isPublicContentPath(pathname) || document.querySelector("[data-page-not-found]")) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ path: pathname });
    fetch(`/api/v1/content-blocks?${params}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const result = await response.json();
        if (!controller.signal.aborted && Array.isArray(result.data)) setLoaded({ path: pathname, entries: result.data });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [pathname]);

  return <ManagedContentContext.Provider value={loaded?.path === pathname ? loaded.entries : []}>{children}</ManagedContentContext.Provider>;
}

export function ManagedContent({ placement }: { placement: "before" | "after" | "footer" }) {
  const entries = useContext(ManagedContentContext);
  const { language } = useLanguage();
  return entries.filter((entry) => entry.placement === placement).map((entry) => (
    <section key={entry.slug} className="managed-editorial prose-news mx-auto my-6 w-full max-w-7xl px-4 sm:px-6">
      <h2>{language === "en" ? entry.title_en || entry.title : entry.title}</h2>
      <div dangerouslySetInnerHTML={{ __html: language === "en" ? entry.body_en || entry.body : entry.body }} />
    </section>
  ));
}

export function ManagedPageBody({ body, bodyEn }: { body: string; bodyEn: string | null }) {
  const { language } = useLanguage();
  return <div className="prose-news" dangerouslySetInnerHTML={{ __html: language === "en" ? bodyEn || body : body }} />;
}
