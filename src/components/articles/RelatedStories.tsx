"use client";

import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { publicArticlePath } from "@/lib/public-articles";
import { formatStableDate } from "@/lib/utils";
import type { HomeArticle } from "@/lib/home-api";

type Story = Pick<HomeArticle, "id" | "slug" | "short_id" | "title" | "title_en" | "featured_image" | "published_at">;

export function RelatedStories({ stories }: { stories: Story[] }) {
  const { language } = useLanguage();
  if (!stories.length) return null;
  return (
    <section aria-labelledby="related-title" className="related-stories mt-10">
      <h2 id="related-title" className="rail-title">{language === "ne" ? "सम्बन्धित समाचार" : "Related stories"}</h2>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stories.map(story => (
          <Link key={story.id} className="group min-w-0" href={publicArticlePath(story.slug, story.short_id)}>
            <div className="relative mb-3 aspect-video overflow-hidden rounded-md bg-surface-alt">
              <ImageWithFallback src={story.featured_image || "/images/placeholder-news.svg"}
                alt="" fill sizes="(min-width: 1024px) 24vw, (min-width: 640px) 48vw, 100vw" className="object-cover" />
            </div>
            {story.published_at && (
              <time dateTime={new Date(story.published_at).toISOString()} className="text-xs font-semibold text-muted">
                {formatStableDate(new Date(story.published_at), language)}
              </time>
            )}
            <h3 className="mt-1 text-lg font-bold leading-relaxed group-hover:text-primary [overflow-wrap:anywhere]">
              {(language === "en" && story.title_en) || story.title}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}
