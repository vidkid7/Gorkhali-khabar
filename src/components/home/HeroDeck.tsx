"use client";

import Link from "next/link";
import { Clock3, UserRound } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { timeAgo } from "@/lib/utils";
import { publicArticlePath } from "@/lib/public-articles";
import { HomeImages } from "./HomeImages";
import type { HomeArticle } from "@/lib/home-api";

export function HeroDeck({ articles }: { articles: HomeArticle[] }) {
  const { language } = useLanguage();
  const [active, ...others] = articles.slice(0, 3);
  if (!active) return null;

  const title = (article: HomeArticle) =>
    language === "en" && article.title_en ? article.title_en : article.title;
  const category = language === "en" && active.category.name_en
    ? active.category.name_en
    : active.category.name;
  const excerpt = language === "en" && active.excerpt_en ? active.excerpt_en : active.excerpt;

  return (
    <div className="editorial-band editorial-band--lead">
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
              <Link href={publicArticlePath(active.slug, active.short_id)} className="hero-lead__image mt-4 block">
                <HomeImages story={active} alt={title(active)} priority sizes="(max-width: 1023px) 100vw, 48vw" />
              </Link>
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
          </article>
        </div>
        {others.length > 0 && (
          <div className="hero-secondary">
            {others.map(story => (
              <Link key={story.id} className="hero-side group min-w-0" href={publicArticlePath(story.slug, story.short_id)}>
                <div className="hero-lead__image">
                  <HomeImages story={story} sizes="(max-width: 639px) 32vw, (max-width: 1023px) 50vw, 25vw" />
                </div>
                <span className="mt-3 block text-sm font-bold text-accent">
                  {language === "en" && story.category.name_en ? story.category.name_en : story.category.name}
                </span>
                <h2 className="mt-1 text-xl font-bold leading-[1.45] group-hover:text-accent lg:text-2xl">{title(story)}</h2>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
