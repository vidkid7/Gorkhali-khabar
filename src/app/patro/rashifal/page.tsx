"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PatroTabs } from "@/components/patro/PatroTabs";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { useLanguage } from "@/contexts/LanguageContext";
import { ZodiacIcon } from "@/lib/decorative-icons";
import { Star } from "lucide-react";

type RashifalEntry = {
  sign: string; sign_ne?: string | null;
  prediction: string; prediction_en?: string | null;
  rating?: number | null;
};

export default function RashifalPage() {
  const { language } = useLanguage();
  const [entries, setEntries] = useState<RashifalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [noData, setNoData] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedSign, setSelectedSign] = useState<string | null>(null);
  const mn = (ne: string, en: string) => language === "ne" ? ne : en;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNoData(false);
    setLoadError(false);

    fetch("/api/v1/rashifal")
      .then(async (response) => {
        const result = await response.json();
        if (!active) return;
        if (response.status === 404 || (response.ok && result.success && Array.isArray(result.data) && result.data.length === 0)) {
          setEntries([]);
          setNoData(true);
          return;
        }
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error("Could not load horoscope data");
        }
        setEntries(result.data);
      })
      .catch(() => {
        if (!active) return;
        setEntries([]);
        setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [retryCount]);

  const selected = selectedSign ? entries.find(e => e.sign === selectedSign) : null;

  return (
    <>
      <Header />
      <div className="mx-auto max-w-6xl px-4 py-8" style={{ minHeight: "100vh" }}>
        <PublicPageHeader title={mn("आजको राशिफल", "Today's Horoscope")} eyebrow="Horoscope" description={mn("दैनिक राशिफल — तपाईंको राशि छान्नुहोस्", "Daily horoscope: select your zodiac sign")} breadcrumbs={[{ label: mn("गृहपृष्ठ", "Home"), href: "/" }, { label: mn("राशिफल", "Horoscope") }]} />

        <PatroTabs />

        {/* Sign selector grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 mb-6">
          {entries.map(e => (
            <button key={e.sign} onClick={() => setSelectedSign(e.sign)}
              className="flex flex-col items-center gap-1 rounded-[6px] border-b-2 p-3 transition-colors"
              style={{
                background: selectedSign === e.sign ? "var(--surface-alt)" : "var(--surface)",
                color: selectedSign === e.sign ? "var(--primary)" : "var(--foreground)",
                borderColor: selectedSign === e.sign ? "var(--primary)" : "var(--border)",
              }}>
              <span className="text-2xl"><ZodiacIcon sign={e.sign} className="h-7 w-7" /></span>
              <span className="text-xs font-semibold">{language === "ne" ? e.sign_ne : e.sign}</span>
            </button>
          ))}
        </div>

        {/* Selected sign prediction */}
        {selected && (
          <div className="utility-panel overflow-hidden animate-fadeIn"
            style={{ border: "1px solid var(--border)", background: "var(--surface)" }}>
            <div className="px-5 py-4 flex items-center gap-3"
              style={{ background: "var(--primary)", color: "#fff" }}>
              <span className="text-3xl"><ZodiacIcon sign={selected.sign} className="h-8 w-8" /></span>
              <div>
                <h2 className="text-lg font-black" style={{ fontFamily: "var(--font-nepali-serif)" }}>{language === "ne" ? selected.sign_ne : selected.sign}</h2>
                {selected.rating && (
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < selected.rating! ? "opacity-100 fill-current" : "opacity-30"}`} />
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="p-5">
              <p className="text-sm leading-relaxed" style={{ color: "var(--foreground)" }}>
                {language === "en" && selected.prediction_en ? selected.prediction_en : selected.prediction}
              </p>
            </div>
          </div>
        )}

        {loading && (
          <div className="text-center py-12" style={{ color: "var(--muted)" }} role="status">
            {mn("लोड हुँदैछ...", "Loading...")}
          </div>
        )}

        {!loading && !entries.length && (
          <div className="text-center py-12 space-y-3" style={{ color: "var(--muted)" }}>
            <p role="status">
              {loadError
                ? mn("राशिफल लोड गर्न सकिएन।", "Could not load today's horoscope.")
                : noData
                  ? mn("आजको राशिफल उपलब्ध छैन।", "No horoscope has been published for today.")
                  : mn("आजको राशिफल उपलब्ध छैन।", "No horoscope is available.")}
            </p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
              style={{ background: "var(--primary)" }}
            >
              {mn("फेरि प्रयास गर्नुहोस्", "Try again")}
            </button>
          </div>
        )}
      </div>
      <Footer />
    </>
  );
}
