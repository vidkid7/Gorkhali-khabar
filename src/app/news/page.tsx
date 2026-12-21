import type { Metadata } from "next";
import { NewsIndex } from "@/components/public/NewsIndex";
import { SitePage } from "@/components/public/SitePage";
import { prisma } from "@/lib/prisma";
import { buildPublicArticleWhere } from "@/lib/public-articles";
import { publicArticleListSelect } from "@/lib/public-detail-data";
import { filterSampleStories, sampleTopics } from "@/lib/sample-stories";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "समाचार | News", description: "Browse Gorkhali Khabar stories by topic or search in Nepali and English." };

const pageSize = 12;

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; page?: string }> }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const category = typeof params.category === "string" ? params.category.trim().slice(0, 80) : "";
  const requestedPage = typeof params.page === "string" ? Math.max(1, parseInt(params.page, 10) || 1) : 1;
  const topics = new Map(Object.entries(sampleTopics).map(([slug, topic]) => [slug, { slug, name: topic.ne, name_en: topic.en as string | null }]));
  const where = buildPublicArticleWhere({ category, search: query });
  let totalPages = 0;
  let page = 1;
  let unavailable = false;
  const getArticles = (onPage: number) => prisma.article.findMany({
    where, select: publicArticleListSelect, orderBy: [{ published_at: "desc" }, { id: "desc" }],
    skip: (onPage - 1) * pageSize, take: pageSize,
  });
  let articles: Awaited<ReturnType<typeof getArticles>> = [];

  try {
    const [total, sections] = await Promise.all([
      prisma.article.count({ where }),
      prisma.category.findMany({ where: { is_active: true }, select: { slug: true, name: true, name_en: true }, orderBy: { sort_order: "asc" } }),
    ]);
    sections.forEach((topic) => topics.set(topic.slug, topic));
    totalPages = Math.ceil(total / pageSize);
    page = Math.min(requestedPage, Math.max(1, totalPages));
    articles = total ? await getArticles(page) : [];
  } catch (error) {
    console.error("News index lookup failed:", error);
    unavailable = true;
  }
  if (category && !topics.has(category)) topics.set(category, { slug: category, name: category, name_en: category });

  return (
    <SitePage title={{ ne: "समाचार र लेख", en: "News & stories" }} description={{ ne: "विषय छान्नुहोस् वा गोर्खाली खबरका लेखहरू खोज्नुहोस्।", en: "Browse the newsroom by topic or search for a story." }}>
      <NewsIndex articles={articles} topics={[...topics.values()]} samples={page === 1 ? filterSampleStories(category, query) : []} query={query} category={category} page={page} totalPages={totalPages} unavailable={unavailable} />
    </SitePage>
  );
}
