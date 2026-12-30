"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage, toNepaliDigits } from "@/contexts/LanguageContext";
import { publicArticlePath } from "@/lib/public-articles";
import type { HomeArticle } from "@/lib/home-api";

type Story = Pick<HomeArticle, "id" | "title" | "title_en" | "short_id" | "slug">;

export function RankedNews({ stories }: { stories: Story[] }) {
  const ne = useLanguage().language === "ne";
  return (
    <ol className="ranked-news">
      {stories.map((story, i) => (
        <li key={story.id}>
          <Link href={publicArticlePath(story.slug, story.short_id)}>
            <span aria-hidden="true">{ne ? toNepaliDigits(i + 1) : i + 1}</span>
            <span>{(!ne && story.title_en) || story.title}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function LatestNews({ initial, exclude }: { initial: Story[]; exclude: string[] }) {
  const ne = useLanguage().language === "ne";
  const [updated, setUpdated] = useState<Story[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/v1/articles?pageSize=9", { cache: "no-store", signal: controller.signal });
        if (!res.ok) return;
        const result = await res.json();
        if (Array.isArray(result.data?.data)) setUpdated(result.data.data);
      } catch {
        // Keep the last published list when offline.
      }
    }, 60000);
    return () => { clearInterval(timer); controller.abort(); };
  }, []);
  const latest = (updated ?? initial).filter(item => !exclude.includes(item.id)).slice(0, 5);
  if (latest.length < 3) return null;
  return (
    <section id="latest-news" className="news-rail__latest scroll-mt-36" aria-label={ne ? "भर्खरै" : "Latest news"}>
      <h2 className="rail-title">
        {ne ? "भर्खरै" : "Latest news"}
        <Link href="/news">{ne ? "सबै हेर्नुहोस्" : "See all"} ↗</Link>
      </h2>
      <RankedNews stories={latest} />
    </section>
  );
}
