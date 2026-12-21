"use client";

import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";

export default function NotFound() {
  const { t } = useLanguage();
  
  return (
    <main className="account-shell" data-page-not-found>
      <div className="utility-panel account-panel text-center">
        <p className="mb-4 text-5xl font-extrabold tabular-nums text-accent">404</p>

        {/* Message */}
        <h1 className="text-2xl font-bold text-foreground mb-3" style={{ fontFamily: "var(--font-nepali-serif)" }}>
          {t("errors.notFound")}
        </h1>
        <p className="text-muted mb-10 leading-relaxed">
          {t("errors.notFoundDesc")}
        </p>

        {/* Actions */}
        <div className="flex flex-wrap justify-center gap-3 mb-10">
          <Link href="/" className="btn-primary">
            {t("errors.goHome")}
          </Link>
          <Link href="/search" className="btn-secondary">
            {t("errors.search")}
          </Link>
        </div>

        {/* Divider */}
        <div className="border-t border-border pt-8">
          <p className="text-xs text-muted mb-4 uppercase tracking-widest font-medium">
            {t("common.noResults")}
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-sm text-muted">
            <Link href="/about" className="hover:text-accent transition-colors">
              {t("errors.aboutUs")}
            </Link>
            <Link href="/privacy-policy" className="hover:text-accent transition-colors">
              {t("errors.privacyPolicy")}
            </Link>
            <Link href="/terms-of-service" className="hover:text-accent transition-colors">
              {t("errors.termsOfService")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
