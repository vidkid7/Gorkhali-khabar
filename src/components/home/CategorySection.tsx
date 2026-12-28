"use client";

import Link from "next/link";
import { Clock3 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { timeAgo } from "@/lib/utils";
import { publicArticlePath } from "@/lib/public-articles";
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
  if (articles.length < 3) return null;

  const [lead, ...headlines] = articles;

  return (
    <section className={`category-section category-section--${layout}`}>
      <SectionHeader titleKey={sectionKey} title={title} titleEn={titleEn} color={color} href={`/categories/${slug}`} />
      <div className="category-section__layout">
        <div className="category-section__lead">
          <ArticleCard
            slug={lead.slug}
            short_id={lead.short_id}
            title={lead.title}
            title_en={lead.title_en}
            excerpt={lead.excerpt}
            excerpt_en={lead.excerpt_en}
            featured_image={lead.featured_image}
            category={lead.category}
            author={lead.author}
            reading_time={lead.reading_time}
            published_at={lead.published_at}
            view_count={lead.view_count}
            comment_count={lead.comment_count}
            variant="hero"
          />
        </div>
        <ul className="category-section__headlines">
          {headlines.slice(0, 5).map((article) => (
            <li key={article.id}>
              <Link href={publicArticlePath(article.slug, article.short_id)}>
                <span className="category-section__headline">
                  {language === "en" && article.title_en ? article.title_en : article.title}
                </span>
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
