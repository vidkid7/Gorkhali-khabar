"use client";

import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { RankedNews } from "@/components/ui/RankedNews";
import type { HomeArticle } from "@/lib/home-api";

type TabKey = "trending" | "mostRead" | "mostCommented";

const tabLabels: Record<TabKey, { ne: string; en: string }> = {
  trending: { ne: "यो साता", en: "This week" },
  mostRead: { ne: "धेरै पढिएको", en: "Most read" },
  mostCommented: { ne: "धेरै टिप्पणी", en: "Most commented" },
};

export function PopularStoriesTabs({
  trending,
  mostRead,
  mostCommented,
}: {
  trending: HomeArticle[];
  mostRead: HomeArticle[];
  mostCommented: HomeArticle[];
}) {
  const { language } = useLanguage();
  const allChoices: Array<{ key: TabKey; articles: HomeArticle[] }> = [
    { key: "mostRead", articles: mostRead },
    { key: "trending", articles: trending },
    { key: "mostCommented", articles: mostCommented },
  ];
  const choices = allChoices.filter((choice) => choice.articles.length >= 3);
  const [selected, setSelected] = useState<TabKey>(choices[0]?.key ?? "trending");
  const active = choices.find((choice) => choice.key === selected) ?? choices[0];

  if (!active) return null;

  return (
    <section aria-labelledby="popular-stories-heading" className="popular-stories">
      <h2 id="popular-stories-heading" className="rail-title">{language === "ne" ? "ट्रेन्डिङ" : "Trending"}</h2>
      <div className="popular-stories__tabs" role="tablist" aria-label={language === "ne" ? "लोकप्रिय समाचार" : "Popular stories"}>
        {choices.map(({ key }) => (
          <button
            key={key}
            id={`popular-tab-${key}`}
            type="button"
            role="tab"
            aria-selected={active.key === key}
            aria-controls="popular-stories-panel"
            onClick={() => setSelected(key)}
            className="popular-stories__tab"
          >
            {language === "ne" ? tabLabels[key].ne : tabLabels[key].en}
          </button>
        ))}
      </div>
      <div id="popular-stories-panel" role="tabpanel" aria-labelledby={`popular-tab-${active.key}`}>
        <RankedNews stories={active.articles.slice(0, 5)} />
      </div>
    </section>
  );
}
