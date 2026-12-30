"use client";

import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/contexts/LanguageContext";
import { sampleStories, sampleTopics } from "@/lib/sample-stories";
import { publicContentPath } from "@/lib/public-articles";
import { formatStableDate } from "@/lib/utils";

type SampleStory = (typeof sampleStories)[number];

function SampleImage({ story, language }: { story: SampleStory; language: "ne" | "en" }) {
  const index = sampleStories.findIndex((entry) => entry.slug === story.slug);

  return (
    <div
      role="img"
      aria-label={story.alt[language]}
      className="sample-story__image"
      style={{ backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 100}%` }}
    />
  );
}

export function SampleStories({ stories }: { stories: SampleStory[] }) {
  const { language } = useLanguage();
  if (!stories.length) return null;

  return (
    <section aria-labelledby="sample-stories-heading">
      <h2 id="sample-stories-heading" className="font-editorial text-2xl font-bold text-foreground">
        {language === "ne" ? "नमुना लेखहरू" : "Sample stories"}
      </h2>
      <p className="mb-4 mt-2 text-sm text-muted">
        {language === "ne" ? "यी काल्पनिक सम्पादकीय उदाहरण हुन्।" : "These fictional editorial examples demonstrate our story formats."}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stories.map((story) => (
          <Link key={story.slug} href={publicContentPath("/news/examples", story.slug)} className="editorial-card group flex h-full flex-col overflow-hidden">
            <SampleImage story={story} language={language} />
            <div className="space-y-2 p-4 sm:p-5">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs font-semibold text-muted">
                <span className="text-primary">{sampleTopics[story.category][language]}</span>
                <time dateTime={story.date}>{formatStableDate(new Date(story.date), language)}</time>
              </p>
              <h3 className="line-clamp-3 font-editorial text-lg font-bold leading-[1.5] text-foreground group-hover:text-accent">{story.title[language]}</h3>
              <p className="line-clamp-3 text-sm leading-7 text-muted">{story.excerpt[language]}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function SampleStoryContent({ story }: { story: SampleStory }) {
  const { language } = useLanguage();
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-muted">
        <span className="text-primary">{sampleTopics[story.category][language]}</span>
        <span className="inline-flex items-center gap-1">
          <Image src="/icons/gk-48.png" unoptimized alt="" width={24} height={24} className="rounded-full" />
          {language === "ne" ? "गोर्खाली खबर" : "Gorkhali Khabar"}
        </span>
        <time dateTime={story.date}>{formatStableDate(new Date(story.date), language)}</time>
      </p>
      <figure className="sample-story__figure overflow-hidden rounded-xl">
        <SampleImage story={story} language={language} />
        <figcaption className="border-t border-border px-4 py-2 text-xs text-muted">
          {language === "ne" ? "नमुना लेखका लागि तयार गरिएको चित्र" : "Illustration created for this sample story"}
        </figcaption>
      </figure>
      <div className="reading-copy space-y-5">
        {story.body[language].map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
      <Link href="/news" className="btn-secondary inline-flex">
        {language === "ne" ? "सबै लेखमा फर्कनुहोस्" : "Back to all stories"}
      </Link>
    </article>
  );
}
