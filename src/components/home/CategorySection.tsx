"use client";

import Link from "next/link";
import { Clock3 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { timeAgo } from "@/lib/utils";
import { hasStoryPhoto, publicArticlePath } from "@/lib/public-articles";
import { HomeImages } from "./HomeImages";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { SectionHeader } from "./SectionHeader";

interface CategoryArticle {
  id: string;
  short_id?: number;
  slug: string;
  title: string;
  title_en?: string | null;
  excerpt?: string | null;
  excerpt_en?: string | null;
  featured_image?: string | null;
  homepage_second_image?: string | null;
  published_at?: string | Date | null;
  view_count: number;
  reading_time?: number | null;
  comment_count?: number;
  author: { name?: string | null };
  category: { name: string; name_en?: string | null; slug: string; color: string };
}

interface CategorySectionProps {
  sectionKey: string;
  title?: string;
  titleEn?: string | null;
  articles: CategoryArticle[];
  color: string;
  slug: string;
  layout?: "grid" | "featured" | "list";
}

export function CategorySection({
  sectionKey,
  title,
  titleEn,
  articles,
  color,
  slug,
  layout = "featured",
}: CategorySectionProps) {
  const { language } = useLanguage();
  if (!articles.length) return null;

  const [lead, ...headlines] = articles;
  const pair = layout !== "list" && headlines.length >= 3;

  function story(article: CategoryArticle) {
    const image = article.featured_image;
    return (
      <li key={article.id}>
        <Link href={publicArticlePath(article.slug, article.short_id)}>
          {hasStoryPhoto(image) && (
            <span className="category-section__thumb">
              <HomeImages story={article}
                sizes={pair && headlines.length === 3 && article === headlines[2] ? "(min-width: 1024px) 320px, 80px" : "112px"}
              />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="category-section__headline">
              {language === "en" && article.title_en ? article.title_en : article.title}
            </h3>
            {article.published_at && (
              <time dateTime={new Date(article.published_at).toISOString()}>
                <Clock3 aria-hidden="true" />
                {timeAgo(new Date(article.published_at), language)}
              </time>
            )}
          </div>
        </Link>
      </li>
    );
  }

  return (
    <section className={`category-section category-section--${layout}`}>
      <SectionHeader titleKey={sectionKey} title={title} titleEn={titleEn} color={color} href={`/categories/${slug}`} />
      {layout === "grid" || articles.length < 3 ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {articles.map(article => <ArticleCard key={article.id} {...article} variant="archive" calendarDate />)}
        </div>
      ) : <div className="category-section__layout">
        <div className="category-section__lead">
          <ArticleCard {...lead} variant={hasStoryPhoto(lead.featured_image) ? "default" : "archive"} calendarDate />
          {pair && (
            <ul className="category-section__pair">{headlines.slice(0, 2).map(story)}</ul>
          )}
        </div>
        <ul className="category-section__headlines">
          {headlines.slice(pair ? 2 : 0, 5).map(story)}
        </ul>
      </div>}
    </section>
  );
}
