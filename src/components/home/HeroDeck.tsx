"use client";

import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatStableDate } from "@/lib/utils";
import { hasStoryPhoto, publicArticlePath } from "@/lib/public-articles";
import { HomeImages } from "./HomeImages";
import type { HomeArticle } from "@/lib/home-api";

export function HeroDeck({ articles }: { articles: HomeArticle[] }) {
  const { language } = useLanguage();
  const en = language === "en";
  if (!articles.length) return null;
  return (
    <section className="hero-deck" aria-label={en ? "Top stories" : "मुख्य समाचार"}>
      {articles.slice(0, 2).map((story, index) => {
        const title = (en && story.title_en) || story.title;
        const excerpt = (en && story.excerpt_en) || story.excerpt;
        const href = publicArticlePath(story.slug, story.short_id);
        const Heading = index ? "h2" : "h1";
        return (
          <article className="hero-lead" key={story.id}>
            <Link className="hero-lead__category" href={"/categories/" + encodeURIComponent(story.category.slug)}>
              {(en && story.category.name_en) || story.category.name}
            </Link>
            <Heading className="hero-lead__title"><Link href={href}>{title}</Link></Heading>
            <div className="hero-lead__meta">
              <span>{story.author.name || (en ? "Gorkhali Khabar" : "गोर्खाली खबर")}</span>
              {story.published_at && <time dateTime={new Date(story.published_at).toISOString()}>{formatStableDate(new Date(story.published_at), language)}</time>}
            </div>
            {hasStoryPhoto(story.featured_image) && <Link href={href} className="hero-lead__image block">
              <HomeImages story={story} alt={title} priority={!index} sizes="(max-width: 1023px) 100vw, min(85vw, 80rem)" />
            </Link>}
            {excerpt && <p className="hero-lead__excerpt">{excerpt}</p>}
          </article>
        );
      })}
    </section>
  );
}
