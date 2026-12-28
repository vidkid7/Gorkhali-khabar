"use client";

import Link from "next/link";
import { ArrowUpRight, Clock3, UserRound } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { timeAgo } from "@/lib/utils";
import { publicArticlePath } from "@/lib/public-articles";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { AdSlot } from "@/components/ads/AdSlot";

interface HeroArticle {
  id: string;
  short_id?: number;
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
  const [active, ...others] = articles.slice(0, 3);
  const updates = latestUpdates.filter(item => !articles.some(story => story.id === item.id)).slice(0, 6);

  const title = (article: HeroArticle) =>
    language === "en" && article.title_en ? article.title_en : article.title;
  const category = language === "en" && active?.category.name_en
    ? active.category.name_en
    : active?.category.name;
  const excerpt = language === "en" && active?.excerpt_en ? active.excerpt_en : active?.excerpt;

  return (
    <div className="editorial-band editorial-band--lead">
      {active && (
        <section className="hero-deck" aria-label={language === "ne" ? "मुख्य समाचार" : "Top stories"}>
          <div className="hero-deck__main">
            <article className="hero-lead">
              <div className="hero-lead__copy">
                <p className="hero-lead__category">
                  <Link href={`/categories/${encodeURIComponent(active.category.slug)}`}>{category}</Link>
                </p>
                <h1 className="hero-lead__title">
                  <Link href={publicArticlePath(active.slug, active.short_id)}>{title(active)}</Link>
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
              <Link href={publicArticlePath(active.slug, active.short_id)} className="hero-lead__image block">
                <ImageWithFallback
                  src={active.featured_image || "/images/placeholder-news.svg"}
                  alt={title(active)}
                  fill
                  priority
                  sizes="(max-width: 1023px) 100vw, 66vw"
                  className="object-cover"
                  fallbackClassName="absolute inset-0 overflow-hidden bg-surface-alt"
                />
              </Link>
            </article>
          </div>
          {others.length > 0 && (
            <div className="hero-secondary">
              {others.map(story => (
                <Link key={story.id} className="group block min-w-0" href={publicArticlePath(story.slug, story.short_id)}>
                  <div className="hero-lead__image">
                    <ImageWithFallback src={story.featured_image || "/images/placeholder-news.svg"} alt="" fill
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 32vw" className="object-cover" />
                  </div>
                  <span className="mt-3 block text-sm font-bold text-accent">
                    {language === "en" && story.category.name_en ? story.category.name_en : story.category.name}
                  </span>
                  <h2 className="mt-1 text-xl font-bold leading-[1.45] group-hover:text-accent lg:text-2xl">{title(story)}</h2>
                </Link>
              ))}
              <AdSlot position="SIDEBAR" format="sidebar" className="hero-sidebar-ad justify-self-center" />
              <AdSlot position="SIDEBAR" format="sidebar-tall" className="hero-sidebar-ad justify-self-center" />
            </div>
          )}
        </section>
      )}

      {updates.length >= 3 && (
        <aside id="latest-news" className="hero-updates scroll-mt-28" aria-labelledby="hero-updates-title">
          <div className="hero-updates__heading">
            <h2 id="hero-updates-title">{language === "ne" ? "ताजा समाचार" : "Latest news"}</h2>
            <Link href="/news" className="hero-updates__all">
              {language === "ne" ? "सबै हेर्नुहोस्" : "See all"} <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
          <ol className="hero-updates__list">
            {updates.map((article) => (
              <li key={article.id}>
                <Link href={publicArticlePath(article.slug, article.short_id)}>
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
        </aside>
      )}
    </div>
  );
}
