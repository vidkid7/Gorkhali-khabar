"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PatroTabs } from "@/components/patro/PatroTabs";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { useLanguage } from "@/contexts/LanguageContext";

type Rate = { code: string; name: string; name_ne: string; buy: number; sell: number; unit: number };

const FLAGS: Record<string, string> = {
  USD: "🇺🇸", EUR: "🇪🇺", GBP: "🇬🇧", CHF: "🇨🇭", AUD: "🇦🇺",
  CAD: "🇨🇦", SGD: "🇸🇬", JPY: "🇯🇵", CNY: "🇨🇳", SAR: "🇸🇦",
  QAR: "🇶🇦", THB: "🇹🇭", AED: "🇦🇪", MYR: "🇲🇾", KRW: "🇰🇷", INR: "🇮🇳",
};

export default function ForexPage() {
  const { language } = useLanguage();
  const [rates, setRates] = useState<Rate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const mn = (ne: string, en: string) => language === "ne" ? ne : en;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);

    fetch("/api/v1/finance/exchange-rates")
      .then(async (response) => {
        const result = await response.json();
        if (!active) return;
        if (response.status === 404) {
          setRates([]);
          return;
        }
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error("Could not load exchange rates");
        }
        setRates(result.data);
      })
      .catch(() => {
        if (!active) return;
        setRates([]);
        setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [retryCount]);

  return (
    <>
      <Header />
      <div className="mx-auto max-w-6xl px-4 py-8" style={{ minHeight: "100vh" }}>
        <PublicPageHeader title={mn("विदेशी विनिमय दर", "Foreign Exchange Rates")} eyebrow="Finance" description={mn("नेपाल राष्ट्र बैंकको विनिमय दर", "Nepal Rastra Bank exchange rates")} breadcrumbs={[{ label: mn("गृहपृष्ठ", "Home"), href: "/" }, { label: mn("विनिमय दर", "Forex") }]} />

        <PatroTabs />

        <div className="utility-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "var(--primary)", color: "#fff" }}>
                  <th className="text-left px-4 py-3 font-bold">{mn("मुद्रा", "Currency")}</th>
                  <th className="text-center px-4 py-3 font-bold">{mn("एकाइ", "Unit")}</th>
                  <th className="text-right px-4 py-3 font-bold">{mn("खरिद", "Buy")}</th>
                  <th className="text-right px-4 py-3 font-bold">{mn("बिक्री", "Sell")}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--border)" }}>
                {loading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center" style={{ color: "var(--muted)" }} role="status">
                    {mn("लोड हुँदैछ...", "Loading exchange rates...")}
                  </td></tr>
                ) : rates.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center" style={{ color: "var(--muted)" }}>
                    <p role="status">
                      {loadError
                        ? mn("विनिमय दर लोड गर्न सकिएन।", "Could not load exchange rates.")
                        : mn("विनिमय दरहरू प्रकाशित भएपछि यहाँ देखिनेछन्।", "No exchange rates have been published yet.")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRetryCount((count) => count + 1)}
                      disabled={loading}
                      className="mt-3 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                      style={{ background: "var(--primary)" }}
                    >
                      {mn("फेरि प्रयास गर्नुहोस्", "Try again")}
                    </button>
                  </td></tr>
                ) : rates.map(r => (
                  <tr key={r.code} className="transition-colors hover:bg-[var(--surface-alt)]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{FLAGS[r.code] ?? "💵"}</span>
                        <div>
                          <p className="font-semibold" style={{ color: "var(--foreground)" }}>{r.code}</p>
                          <p className="text-xs" style={{ color: "var(--muted)" }}>
                            {language === "ne" ? r.name_ne : r.name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-center px-4 py-3" style={{ color: "var(--muted)" }}>{r.unit}</td>
                    <td className="text-right px-4 py-3 font-semibold" style={{ color: "var(--foreground)" }}>
                      {r.buy.toFixed(2)}
                    </td>
                    <td className="text-right px-4 py-3 font-semibold" style={{ color: "var(--foreground)" }}>
                      {r.sell.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs mt-4 text-center" style={{ color: "var(--muted)" }}>
          {mn("स्रोत: नेपाल राष्ट्र बैंक", "Source: Nepal Rastra Bank")}
        </p>
      </div>
      <Footer />
    </>
  );
}
