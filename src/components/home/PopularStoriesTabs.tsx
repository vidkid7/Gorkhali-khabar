"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { useLanguage, toNepaliDigits } from "@/contexts/LanguageContext";
import { publicArticlePath } from "@/lib/public-articles";
import { timeAgo } from "@/lib/utils";
import type { HomeArticle } from "@/lib/home-api";

type TabKey = "trending" | "mostRead" | "mostCommented";

const tabLabels: Record<TabKey, { ne: string; en: string }> = {
  trending: { ne: "ट्रेन्डिङ", en: "Trending" },
  mostRead: { ne: "धेरै पढिएका", en: "Most read" },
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
    { key: "trending", articles: trending },
    { key: "mostRead", articles: mostRead },
    { key: "mostCommented", articles: mostCommented },
  ];
  const choices = allChoices.filter((choice) => choice.articles.length >= 3);
  const [selected, setSelected] = useState<TabKey>(choices[0]?.key ?? "trending");
  const active = choices.find((choice) => choice.key === selected) ?? choices[0];

  if (!active) return null;

  return (
    <section aria-labelledby="popular-stories-heading" className="popular-stories">
      <div className="section-heading-row">
        <h2 id="popular-stories-heading" className="section-heading">
          {language === "ne" ? "पाठकका रोजाइ" : "Reader favorites"}
        </h2>
        <span className="section-heading-accent" aria-hidden="true" />
      </div>
      <div className="popular-stories__tabs" role="tablist" aria-label={language === "ne" ? "लोकप्रिय समाचार" : "Popular stories"}>
        {choices.map(({ key }) => (
          <button
            key={key}
            id={`popular-tab-${key}`}
            type="button"
            role="tab"
            aria-selected={selected === key}
            aria-controls="popular-stories-panel"
            onClick={() => setSelected(key)}
            className="popular-stories__tab"
          >
            {language === "ne" ? tabLabels[key].ne : tabLabels[key].en}
          </button>
        ))}
      </div>
      <ol
        key={active.key}
        id="popular-stories-panel"
        role="tabpanel"
        aria-labelledby={`popular-tab-${active.key}`}
        className="popular-stories__list tab-panel-enter"
      >
        {active.articles.slice(0, 5).map((article, index) => (
          <li key={article.id}>
            <Link href={publicArticlePath(article.slug, article.short_id)} className="popular-stories__item">
              <span className="popular-stories__rank" aria-hidden="true">
                {language === "ne" ? toNepaliDigits(index + 1) : index + 1}
              </span>
              <span className="min-w-0">
                <span className="popular-stories__category">
                  {language === "en" && article.category.name_en ? article.category.name_en : article.category.name}
                </span>
                <span className="popular-stories__title">
                  {language === "en" && article.title_en ? article.title_en : article.title}
                </span>
                {article.published_at && (
                  <span className="popular-stories__time">
                    <Clock3 aria-hidden="true" />
                    {timeAgo(new Date(article.published_at), language)}
                  </span>
                )}
              </span>
              <ArrowUpRight className="popular-stories__arrow" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
