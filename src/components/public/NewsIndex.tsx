"use client";

import Form from "next/form";
import Link from "next/link";
import { toNepaliDigits, useLanguage } from "@/contexts/LanguageContext";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";
import { SampleStories } from "@/components/public/SampleStories";
import type { ComponentProps } from "react";
import type { sampleStories } from "@/lib/sample-stories";

export function NewsIndex({ articles, topics, samples, query, category, page, totalPages, unavailable }: {
  articles: ComponentProps<typeof ArticleCard>[];
  topics: { slug: string; name: string; name_en: string | null }[];
  samples: typeof sampleStories;
  query: string;
  category: string;
  page: number;
  totalPages: number;
  unavailable: boolean;
}) {
  const { language } = useLanguage();
  const ne = language === "ne";
  const resultsHref = (nextPage: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    if (nextPage > 1) params.set("page", String(nextPage));
    return params.size ? `/news?${params}` : "/news";
  };

  return (
    <>
      <Form key={`${query}:${category}`} action="/news" className="utility-panel grid items-end gap-4 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:p-5">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
          {ne ? "लेख खोज्नुहोस्" : "Search stories"}
          <input className="site-field" name="q" type="search" defaultValue={query} maxLength={80} />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
          {ne ? "विषय" : "Category"}
          <select className="site-field" name="category" defaultValue={category}>
            <option value="">{ne ? "सबै विषय" : "All categories"}</option>
            {topics.map((topic) => <option key={topic.slug} value={topic.slug}>{ne ? topic.name : topic.name_en || topic.name}</option>)}
          </select>
        </label>
        <button className="btn-primary justify-center" type="submit">{ne ? "खोज्नुहोस्" : "Search"}</button>
      </Form>
      {(query || category) && <Link href="/news" className="font-semibold text-primary underline-offset-4 hover:underline">{ne ? "फिल्टर हटाउनुहोस्" : "Clear filters"}</Link>}

      {unavailable && <p role="status" className="utility-panel p-4">{ne ? "प्रकाशित समाचार अहिले लोड हुन सकेन। केही बेरपछि फेरि हेर्नुहोस्।" : "Published news is temporarily unavailable. Please try again shortly."}</p>}
      {articles.length > 0 && (
        <section aria-labelledby="published-stories-heading">
          <h2 id="published-stories-heading" className="mb-4 font-editorial text-2xl font-bold">{ne ? "प्रकाशित समाचार" : "Published news"}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {articles.map((article) => <ArticleCard key={article.slug} {...article} calendarDate />)}
          </div>
        </section>
      )}
      {totalPages > 1 && (
        <nav aria-label={ne ? "समाचार पृष्ठहरू" : "News pages"} className="flex flex-wrap items-center gap-3">
          {page > 1 && <Link className="btn-secondary" href={resultsHref(page - 1)}>{ne ? "अघिल्लो" : "Previous"}</Link>}
          <span className="text-sm text-muted">{ne ? toNepaliDigits(page) : page} / {ne ? toNepaliDigits(totalPages) : totalPages}</span>
          {page < totalPages && <Link className="btn-secondary" href={resultsHref(page + 1)}>{ne ? "अर्को" : "Next"}</Link>}
        </nav>
      )}
      <SampleStories stories={samples} />
      {!unavailable && !articles.length && !samples.length && (
        <EditorialEmptyState title={ne ? "लेख भेटिएन" : "No matching stories"} description={ne ? "अर्को शब्द वा विषय छानेर हेर्नुहोस्।" : "Try a different search term or category."} action={{ label: ne ? "सबै लेख" : "See all stories", href: "/news" }} />
      )}
    </>
  );
}
