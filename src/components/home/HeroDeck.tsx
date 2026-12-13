"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Clock3, UserRound } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { timeAgo } from "@/lib/utils";
import { getCategoryColorWithFallback } from "@/lib/utils";
import { publicArticlePath } from "@/lib/public-articles";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { AdSlot } from "@/components/ads/AdSlot";

interface HeroArticle {
  id: string;
  slug: string;
  title: string;
  title_en?: string | null;
  excerpt?: string | null;
  excerpt_en?: string | null;
  featured_image?: string | null;
  published_at?: string | Date | null;
  author: { name?: string | null };
  category: { name: string; name_en?: string | null; slug: string; color: string };
}

export function HeroDeck({
  articles,
  latestUpdates,
}: {
  articles: HeroArticle[];
  latestUpdates: HeroArticle[];
}) {
  const { language } = useLanguage();
  const [activeId, setActiveId] = useState(articles[0]?.id);
  const active = articles.find((article) => article.id === activeId) ?? articles[0];
  const subHeadlines = useMemo(
    () => articles.filter((article) => article.id !== active?.id).slice(0, 4),
    [articles, active?.id],
  );
  const updates = latestUpdates.filter((article) => article.id !== active?.id).slice(0, 6);

  if (!active || articles.length < 3) return null;

  const title = (article: HeroArticle) =>
    language === "en" && article.title_en ? article.title_en : article.title;
  const category = language === "en" && active.category.name_en
    ? active.category.name_en
    : active.category.name;
  const excerpt = language === "en" && active.excerpt_en ? active.excerpt_en : active.excerpt;

  return (
    <section className="hero-deck" aria-label={language === "ne" ? "मुख्य समाचार" : "Top stories"}>
      <div className="hero-deck__main">
        <article className="hero-lead">
          <div className="hero-lead__copy">
            <p className="hero-lead__category">
              <span aria-hidden="true" style={{ backgroundColor: getCategoryColorWithFallback(active.category.slug, active.category.color) }} />
              {category}
            </p>
            <h1 className="hero-lead__title">
              <Link href={publicArticlePath(active.slug)}>{title(active)}</Link>
            </h1>
            {excerpt && <p className="hero-lead__excerpt">{excerpt}</p>}
            <div className="hero-lead__meta">
              {active.author.name && (
                <span><UserRound aria-hidden="true" />{active.author.name}</span>
              )}
              {active.published_at && (
                <span><Clock3 aria-hidden="true" />{timeAgo(new Date(active.published_at), language)}</span>
              )}
            </div>
          </div>
          <div className="hero-lead__image">
            <ImageWithFallback
              src={active.featured_image || "/images/placeholder-news.svg"}
              alt={title(active)}
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 66vw"
              className="object-cover"
              fallbackClassName="absolute inset-0 overflow-hidden bg-surface-alt"
            />
          </div>
        </article>

        {subHeadlines.length >= 3 && (
          <ul className="hero-subheadlines" aria-label={language === "ne" ? "सम्बन्धित मुख्य समाचार" : "More top stories"}>
            {subHeadlines.map((article, index) => (
              <li key={article.id}>
                <span className="hero-subheadlines__bullet" aria-hidden="true">{index + 1}</span>
                <button
                  type="button"
                  onClick={() => setActiveId(article.id)}
                  aria-label={`${language === "ne" ? "मुख्य समाचार बनाउनुहोस्" : "Make lead story"}: ${title(article)}`}
                >
                  {title(article)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {updates.length >= 3 && (
        <aside id="latest-news" className="hero-updates scroll-mt-28" aria-labelledby="hero-updates-title">
          <div className="hero-updates__heading">
            <span className="hero-updates__live" aria-hidden="true" />
            <h2 id="hero-updates-title">{language === "ne" ? "ताजा समाचार" : "Latest news"}</h2>
            <Link href="/categories/samachar" className="hero-updates__all">
              {language === "ne" ? "सबै हेर्नुहोस्" : "See all"}
            </Link>
          </div>
          <ol className="hero-updates__list">
            {updates.map((article) => (
              <li key={article.id}>
                <Link href={publicArticlePath(article.slug)}>
                  <span className="hero-updates__category">
                    {language === "en" && article.category.name_en ? article.category.name_en : article.category.name}
                  </span>
                  <span className="hero-updates__title">{title(article)}</span>
                  {article.published_at && (
                    <time dateTime={new Date(article.published_at).toISOString()} className="hero-updates__time">
                      {timeAgo(new Date(article.published_at), language)}
                    </time>
                  )}
                </Link>
              </li>
            ))}
          </ol>
          <AdSlot position="SIDEBAR" format="sidebar" className="hero-sidebar-ad justify-self-center" />
          <AdSlot position="SIDEBAR" format="sidebar-tall" className="hero-sidebar-ad justify-self-center" />
        </aside>
      )}
    </section>
  );
}
