import { ComponentProps, Fragment } from "react";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { NewsroomLinks, SampleReaderFeedback } from "@/components/public/ReaderSections";
import type { Metadata } from "next";
import { canonicalUrl, defaultOpenGraphImage } from "@/lib/seo";
import type { HomeArticle, HomepageSection } from "@/lib/home-api";
import { getActiveHomepageSections, getPublicHomePayload } from "@/lib/home-data";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BreakingNewsTicker } from "@/components/ui/BreakingNewsTicker";
import { CategorySection } from "@/components/home/CategorySection";
import { HeroDeck } from "@/components/home/HeroDeck";
import { ProvincialNews } from "@/components/home/ProvincialNews";
import { EditorialFeatureStrip } from "@/components/home/EditorialFeatureStrip";
import { MediaHighlights } from "@/components/home/MediaHighlights";
import { PopularStoriesTabs } from "@/components/home/PopularStoriesTabs";
import { RashifalStrip } from "@/components/home/RashifalStrip";
import { AdSlot } from "@/components/ads/AdSlot";
import { MgidScript } from "@/components/ads/Mgid";
import { shouldInsertSectionAd } from "@/components/ads/ad-placement";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "गोर्खाली खबर - सत्य, सन्तुलित र समयमै",
  description: "नेपालको विश्वसनीय अनलाइन समाचार पोर्टल — ताजा समाचार, राजनीति, खेलकुद, व्यापार, मनोरञ्जन",
  alternates: { canonical: canonicalUrl("/") },
  openGraph: {
    title: "गोर्खाली खबर - सत्य, सन्तुलित र समयमै",
    description: "नेपालको विश्वसनीय अनलाइन समाचार पोर्टल",
    url: canonicalUrl("/"),
    images: [defaultOpenGraphImage()],
  },
};

const categorySections = [
  ["sections.feature", "feature", "#ad1457", "featured"],
  ["sections.coverStory", "cover-story", "#bf360c", "grid"],
  ["sections.society", "samaj", "#2e7d32", "featured"],
  ["sections.entertainment", "manoranjan", "#6a1b9a", "grid"],
  ["sections.world", "world", "#37474f", "list"],
  ["sections.health", "swasthya", "#c62828", "grid"],
  ["sections.education", "shiksha", "#ad1457", "featured"],
  ["sections.politics", "rajniti", "#c62828", "grid"],
  ["sections.economy", "arthatantra", "#2e7d32", "featured"],
  ["sections.technology", "prabidhi", "#6a1b9a", "list"],
] as const;

type NormalizedHomeArticle = HomeArticle & {
  view_count: number;
  comment_count: number;
};

function normalizeArticle(article: HomeArticle): NormalizedHomeArticle {
  return {
    ...article,
    view_count: article.view_count ?? 0,
    comment_count: article.comment_count ?? 0,
    category: article.category ?? { name: "समाचार", slug: "samachar", color: "#07579B" },
    author: article.author ?? {},
  };
}

function section(
  titleKey: string,
  slug: string,
  color: string,
  layout: ComponentProps<typeof CategorySection>["layout"],
  articles: HomeArticle[],
  title?: string,
  titleEn?: string | null,
) {
  if (articles.length < 3) return null;
  return (
    <CategorySection
      sectionKey={titleKey}
      title={title}
      titleEn={titleEn}
      slug={slug}
      color={color}
      layout={layout}
      articles={articles.map(normalizeArticle)}
    />
  );
}

export default async function HomePage() {
  let data;
  let managedSections: HomepageSection[] = [];
  try {
    [data, managedSections] = await Promise.all([
      getPublicHomePayload(),
      getActiveHomepageSections().catch(() => []),
    ]);
  } catch (error) {
    console.error("Homepage data request failed:", error);
    data = {
      breakingNews: [],
      featured: [],
      categoryGroups: {},
      trending: [],
      mostRead: [],
      mostCommented: [],
      reels: [],
      matches: [],
      olderArticles: [],
      editorPicks: [],
      provinceGroups: {},
      latestUpdates: [],
      opinion: [],
      mediaHighlights: { reels: [], galleries: [] },
    };
  }

  const provinces: ComponentProps<typeof ProvincialNews>["articlesByProvince"] = {
    bagmati: (data.provinceGroups.bagmati ?? []).map(normalizeArticle),
    koshi: (data.provinceGroups.koshi ?? []).map(normalizeArticle),
    madhesh: (data.provinceGroups.madhesh ?? []).map(normalizeArticle),
    gandaki: (data.provinceGroups.gandaki ?? []).map(normalizeArticle),
    lumbini: (data.provinceGroups.lumbini ?? []).map(normalizeArticle),
    karnali: (data.provinceGroups.karnali ?? []).map(normalizeArticle),
    sudurpaschim: (data.provinceGroups.sudurpaschim ?? []).map(normalizeArticle),
  };

  const renderedSections = managedSections.length > 0
    ? managedSections
    : categorySections.map(([section_key, category_slug, , layout], sort_order) => ({
        id: section_key,
        section_key,
        title: "",
        title_en: null,
        category_slug,
        layout,
        sort_order,
        is_active: true,
      }));
  const renderedCategorySlugs = new Set<string>();
  const heroCandidates = [...data.featured];
  const heroSlugs = new Set(heroCandidates.map((article) => article.slug));
  for (const article of data.latestUpdates) {
    if (!heroSlugs.has(article.slug)) {
      heroCandidates.push(article);
      heroSlugs.add(article.slug);
    }
    if (heroCandidates.length >= 5) break;
  }
  const showHero = heroCandidates.length >= 3;

  return (
    <>
      <MgidScript />
      <Header />
      <BreakingNewsTicker items={data.breakingNews} />
      <main className="public-home public-page-shell mx-auto w-full max-w-7xl min-w-0 px-3 py-5 sm:px-4 sm:py-8">
        <AdSlot position="HEADER" format="leaderboard" className="mx-auto mb-7 sm:mb-10" />
        {showHero ? (
          <section className="editorial-band editorial-band--lead">
            <HeroDeck articles={heroCandidates.map(normalizeArticle)} latestUpdates={data.latestUpdates.map(normalizeArticle)} />
          </section>
        ) : (
          <div id="latest-news" className="mb-8 grid scroll-mt-24 gap-5">
            <NewsroomLinks lead />
            {heroCandidates.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {heroCandidates.map((article) => <ArticleCard key={article.slug} {...normalizeArticle(article)} />)}
              </div>
            )}
          </div>
        )}
        <div className="space-y-10 sm:space-y-14">
          {renderedSections.map((managed, index) => {
            const slug = managed.category_slug ?? "";
            const articles = data.categoryGroups[slug] ?? [];
            const color = articles[0]?.category?.color ?? "#07579B";
            if (articles.length < 3 || renderedCategorySlugs.has(slug)) return null;
            renderedCategorySlugs.add(slug);
            return (
              <Fragment key={managed.id}>
                {section(
                  managed.section_key,
                  slug,
                  color,
                  managed.layout,
                  articles,
                  slug === "samachar" ? (displaySectionTitle(managed.title, managed.section_key) || "समाचार") : managed.title || undefined,
                  managed.title_en,
                )}
                {shouldInsertSectionAd(index) && (
                  <AdSlot
                    position="BETWEEN_SECTIONS"
                    className="mx-auto max-w-[970px]"
                  />
                )}
              </Fragment>
            );
          })}
          <PopularStoriesTabs
            trending={data.trending.map(normalizeArticle)}
            mostRead={data.mostRead.map(normalizeArticle)}
            mostCommented={data.mostCommented.map(normalizeArticle)}
          />
          {section("sections.didYouMiss", "samachar", "#607d8b", "grid", data.olderArticles)}
          <ProvincialNews articlesByProvince={provinces} />
          <EditorialFeatureStrip editorPicks={data.editorPicks} opinion={data.opinion} />
          <RashifalStrip />
          <MediaHighlights reels={data.mediaHighlights.reels} galleries={data.mediaHighlights.galleries} />
          {showHero && <NewsroomLinks />}
          <SampleReaderFeedback />
        </div>
      </main>
      <Footer />
      <AdSlot position="FOOTER" format="mobile-sticky" dismissible />
    </>
  );
}

function displaySectionTitle(title: string, key: string) {
  return key === "sections.latestNews" || title === "ताजा समाचार" ? "समाचार" : title;
}
