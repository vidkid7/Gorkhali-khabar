"use client";

import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import { toNepaliDigits } from "@/contexts/LanguageContext";
import { useEffect } from "react";
import { apiClient } from "@/lib/api/client";
import { formatStableDate } from "@/lib/utils";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { ArticleActions } from "@/components/articles/ArticleActions";
import { CommentsSection } from "@/components/articles/CommentsSection";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { AdSlot } from "@/components/ads/AdSlot";
import { MgidWidget } from "@/components/ads/Mgid";
import {
  shouldShowInArticleAd,
  splitHtmlAtParagraph,
} from "@/components/ads/ad-placement";

interface ArticleContentProps {
  articleId: string;
  title: string;
  title_en?: string | null;
  content: string;
  content_en?: string | null;
  excerpt?: string | null;
  excerpt_en?: string | null;
  featured_image?: string | null;
  ai_summary?: string | null;
  category: { name: string; name_en?: string | null; slug: string; color: string };
  author: { name?: string | null; image?: string | null };
  tags: { name: string; name_en?: string | null; slug: string }[];
  reading_time?: number | null;
  word_count?: number | null;
  view_count: number;
  published_at?: Date | string | null;
  canonicalShareUrl: string;
}

export function ArticleContent({
  articleId,
  title,
  title_en,
  content,
  content_en,
  excerpt,
  excerpt_en,
  featured_image,
  ai_summary,
  category,
  author,
  tags,
  reading_time,
  word_count,
  view_count,
  published_at,
  canonicalShareUrl,
}: ArticleContentProps) {
  const { language, t } = useLanguage();
  const { config } = useSiteConfig();

  useEffect(() => {
    void apiClient.post(`/api/v1/articles/${encodeURIComponent(articleId)}/view`, {}).catch(() => {});
  }, [articleId]);

  const displayTitle = language === "en" && title_en ? title_en : title;
  const displayContent = language === "en" && content_en ? content_en : content;
  const showArticleAd = shouldShowInArticleAd(word_count);
  const { beforeAd, afterAd } = splitHtmlAtParagraph(displayContent);
  const catName = language === "en" && category.name_en ? category.name_en : category.name;
  const views = language === "ne" ? toNepaliDigits(view_count) : view_count;

  const publicationDate = published_at ? new Date(published_at) : null;
  const formattedDate = publicationDate && Number.isFinite(publicationDate.getTime())
    ? formatStableDate(publicationDate, language)
    : null;
  const standfirst = language === "en" && excerpt_en ? excerpt_en : excerpt;

  const readingTimeText = reading_time
    ? `${language === "ne" ? toNepaliDigits(reading_time) : reading_time} ${t("common.minutes")} ${t("common.readingTime")}`
    : null;

  return (
    <article className="article-detail mx-auto w-full min-w-0 max-w-4xl">
      {/* Breadcrumbs */}
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        <Link href="/" className="hover:text-accent">
          {t("common.home")}
        </Link>
        <span>/</span>
        <Link
          href={`/categories/${category.slug}`}
          className="hover:text-accent"
          style={{ fontFamily: "var(--font-nepali-serif)" }}
        >
          {catName}
        </Link>
      </nav>

      <MgidWidget id="2191730" />

      {/* Title */}
      <h1 className="article-headline mb-5 max-w-4xl font-extrabold text-foreground">
        {displayTitle}
      </h1>

      {standfirst && <p className="article-standfirst">{standfirst}</p>}

      {/* Meta */}
      <div className="article-detail__meta mb-7 flex flex-wrap items-center gap-2.5 text-muted sm:gap-4">
        <span
          className="category-badge"
          style={{ "--category-color": category.color } as React.CSSProperties}
        >
          {catName}
        </span>
        {author.name && (
          <span className="flex items-center gap-1">
            {author.image && (
              <Image
                src={author.image}
                alt={author.name}
                width={20}
                height={20}
                className="size-5 rounded-full object-cover"
              />
            )}
            {author.name}
          </span>
        )}
        {formattedDate && publicationDate && <time dateTime={publicationDate.toISOString()}>{formattedDate}</time>}
        {readingTimeText && <span>{readingTimeText}</span>}
        <span>
          {views} {t("article.views")}
        </span>
        {word_count && (
          <span>
            {language === "ne" ? toNepaliDigits(word_count) : word_count}{" "}
            {t("article.wordCount")}
          </span>
        )}
      </div>

      <div className="article-toolbar mb-6 border-y border-border py-3">
        <ArticleActions articleId={articleId} title={displayTitle} url={canonicalShareUrl} />
      </div>

      {/* Featured image */}
      {featured_image && (
        <div className="article-cover mb-8 w-full">
          <ImageWithFallback
            src={featured_image}
            alt={displayTitle}
            fill
            className="object-cover"
            priority
            sizes="(max-width: 768px) 100vw, 800px"
          />
        </div>
      )}

      {/* AI Summary */}
      {ai_summary && (
        <div className="card p-4 mb-6 border-l-4 border-accent">
          <h2 className="text-sm font-bold text-accent mb-2" style={{ fontFamily: "var(--font-nepali-serif)" }}>
            {t("article.aiSummary")}
          </h2>
          <p className="text-sm text-muted leading-relaxed">{ai_summary}</p>
        </div>
      )}

      {/* Content */}
      <div className="reading-copy mb-10">
        <div
          className="prose-news"
          dangerouslySetInnerHTML={{ __html: beforeAd }}
        />
        {afterAd && <MgidWidget id="2191764" />}
        {afterAd && (
          <div
            className="prose-news"
            dangerouslySetInnerHTML={{ __html: afterAd }}
          />
        )}
      </div>

      <MgidWidget id="2191757" />

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-8">
          {tags.map((tag) => (
            <Link
              key={tag.slug}
              href={`/tag/${tag.slug}`}
              className="text-xs px-3 py-1 rounded-full border border-border hover:bg-surface transition-colors"
            >
              #{language === "en" && tag.name_en ? tag.name_en : tag.name}
            </Link>
          ))}
        </div>
      )}

      {showArticleAd && afterAd && <AdSlot position="IN_ARTICLE" className="my-8" compactLabel />}
      {config.features_comments && <CommentsSection articleId={articleId} />}
    </article>
  );
}
