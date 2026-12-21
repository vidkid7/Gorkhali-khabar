"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { useLanguage } from "@/contexts/LanguageContext";

export function SitePage({ title, description, children }: {
  title: { ne: string; en: string };
  description?: { ne: string; en: string };
  children: ReactNode;
}) {
  const { language } = useLanguage();
  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <PublicPageHeader
          title={title[language]}
          description={description?.[language]}
          breadcrumbs={[{ label: language === "ne" ? "गृहपृष्ठ" : "Home", href: "/" }, { label: title[language] }]}
        />
        <div className="mt-7 space-y-8 sm:mt-10">{children}</div>
      </main>
      <Footer />
    </>
  );
}
