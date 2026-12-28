"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock3 } from "lucide-react";
import { useLanguage, toNepaliDigits } from "@/contexts/LanguageContext";
import { publicArticlePath } from "@/lib/public-articles";
import { timeAgo } from "@/lib/utils";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

interface Province {
  key: string;
  ne: string;
  en: string;
  slug: string;
  color: string;
}

const PROVINCES: Province[] = [
  { key: "bagmati", ne: "बागमती", en: "Bagmati", slug: "bagmati-pradesh", color: "#c62828" },
  { key: "koshi", ne: "कोशी", en: "Koshi", slug: "koshi-pradesh", color: "#1565c0" },
  { key: "madhesh", ne: "मधेश", en: "Madhesh", slug: "madhesh-pradesh", color: "#2e7d32" },
  { key: "gandaki", ne: "गण्डकी", en: "Gandaki", slug: "gandaki-pradesh", color: "#6a1b9a" },
  { key: "lumbini", ne: "लुम्बिनी", en: "Lumbini", slug: "lumbini-pradesh", color: "#e65100" },
  { key: "karnali", ne: "कर्णाली", en: "Karnali", slug: "karnali-pradesh", color: "#00695c" },
  { key: "sudurpaschim", ne: "सुदूरपश्चिम", en: "Sudurpaschim", slug: "sudurpaschim-pradesh", color: "#4e342e" },
];

interface Article {
  id: string;
  short_id?: number;
  slug: string;
  title: string;
  title_en?: string | null;
  featured_image?: string | null;
  published_at?: string | Date | null;
  category: { name: string; name_en?: string | null; slug: string; color: string };
}

export function ProvincialNews({ articlesByProvince }: { articlesByProvince: Record<string, Article[]> }) {
  const { language } = useLanguage();
  const available = PROVINCES.filter((province) => (articlesByProvince[province.key] ?? []).length >= 3);
  const [selectedProvince, setSelectedProvince] = useState("bagmati");
  const active = available.find((province) => province.key === selectedProvince) ?? available[0];

  if (!active) return null;

  const articles = articlesByProvince[active.key].slice(0, 6);
  const [lead, ...headlines] = articles;
  const articleTitle = (article: Article) => language === "en" && article.title_en ? article.title_en : article.title;

  return (
    <section className="province-news" aria-labelledby="province-news-title">
      <div className="province-news__heading">
        <span className="province-news__accent" style={{ background: active.color }} aria-hidden="true" />
        <h2 id="province-news-title">{language === "ne" ? "प्रदेश समाचार" : "Provincial news"}</h2>
        <Link href={`/categories/${active.slug}`}>
          {language === "ne" ? "सबै हेर्नुहोस्" : "See all"}
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>

      <div className="province-news__tabs" role="tablist" aria-label={language === "ne" ? "प्रदेश छान्नुहोस्" : "Choose a province"}>
        {available.map((province) => (
          <button
            key={province.key}
            type="button"
            role="tab"
            aria-selected={active.key === province.key}
            aria-controls="province-news-panel"
            onClick={() => setSelectedProvince(province.key)}
          >
            {language === "ne" ? province.ne : province.en}
          </button>
        ))}
      </div>

      <div key={active.key} id="province-news-panel" role="tabpanel" className="province-news__layout tab-panel-enter">
        <Link href={publicArticlePath(lead.slug, lead.short_id)} className="province-news__lead">
          <span className="province-news__image">
            <ImageWithFallback
              src={lead.featured_image || "/images/placeholder-news.svg"}
              alt={articleTitle(lead)}
              fill
              sizes="(max-width: 1023px) 100vw, 40vw"
              className="object-cover"
            />
          </span>
          <span className="province-news__lead-title">{articleTitle(lead)}</span>
        </Link>
        <ul className="province-news__headlines">
          {headlines.map((article, index) => (
            <li key={article.id}>
              <span className="province-news__rank">{language === "ne" ? toNepaliDigits(index + 1) : index + 1}</span>
              <Link href={publicArticlePath(article.slug, article.short_id)}>
                <span>{articleTitle(article)}</span>
                {article.published_at && (
                  <time dateTime={new Date(article.published_at).toISOString()}>
                    <Clock3 aria-hidden="true" />
                    {timeAgo(new Date(article.published_at), language)}
                  </time>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
