import { ArticleSidebar } from "@/components/articles/ArticleSidebar";
import { cache, Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { unstable_cache } from "next/cache";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { findPublicArticle, publicArticleListSelect } from "@/lib/public-detail-data";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { ArticleContent } from "@/components/articles/ArticleContent";
import { ArticleCardSkeleton } from "@/components/ui/SkeletonLoader";
import { sanitizeArticleHtml } from "@/lib/html";
import { articleShareUrl, canonicalUrl, defaultOpenGraphImage } from "@/lib/seo";
import { buildPublicArticleWhere, publicArticlePath } from "@/lib/public-articles";
import { AdSlot } from "@/components/ads/AdSlot";
import { MgidScript, MgidSidebar } from "@/components/ads/Mgid";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string } | { code: string }>;
};

// Share the fresh visibility check between the page and its metadata.
const getArticle = cache(findPublicArticle);

function loadArticle(params: Awaited<Props["params"]>) {
  if ("slug" in params) return getArticle(params.slug);
  if (!/^[1-9]\d{0,9}$/.test(params.code) || Number(params.code) > 2147483647) return null;
  return getArticle(Number(params.code));
}

const getRelatedArticles = unstable_cache(async (categorySlug: string, excludeId: string) => {
  try {
    return await prisma.article.findMany({
      where: { ...buildPublicArticleWhere({ category: categorySlug }), id: { not: excludeId } },
      orderBy: { published_at: "desc" },
      take: 4,
      select: publicArticleListSelect,
    });
  } catch {
    return [];
  }
}, ["public-related-articles-v2"], { revalidate: 30, tags: ["public-articles"] });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = await params;
  const article = await loadArticle(route);
  if (!article) return { title: "Not Found" };

  const url = canonicalUrl(publicArticlePath(article.slug, article.short_id));
  return {
    title: article.title,
    description: article.excerpt || undefined,
    alternates: { canonical: url },
    openGraph: {
      title: article.title,
      description: article.excerpt || undefined,
      url,
      images: article.featured_image ? [article.featured_image] : [defaultOpenGraphImage()],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt || undefined,
      images: article.featured_image ? [article.featured_image] : [defaultOpenGraphImage()],
    },
  };
}

async function RelatedArticles({
  categorySlug,
  excludeId,
}: {
  categorySlug: string;
  excludeId: string;
}) {
  const related = await getRelatedArticles(categorySlug, excludeId);
  if (!related.length) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {related.map((a) => (
        <ArticleCard
          key={a.id}
          slug={a.slug}
          short_id={a.short_id}
          title={a.title}
          title_en={a.title_en}
          featured_image={a.featured_image}
          category={{ ...a.category, color: a.category.color ?? "#07579B" }}
          author={a.author ?? {}}
          reading_time={a.reading_time}
          published_at={a.published_at}
          view_count={a.view_count}
        />
      ))}
    </div>
  );
}

export default async function ArticlePage({ params }: Props) {
  const route = await params;
  const article = await loadArticle(route);

  if (!article) notFound();
  const path = publicArticlePath(article.slug, article.short_id);
  if ("slug" in route && article.short_id) redirect(path);

  return (
    <>
      <MgidScript />
      <Header />
      <main className="public-page-shell mx-auto w-full max-w-7xl pb-safe">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "NewsArticle",
              headline: article.title,
              description: article.excerpt,
              image: article.featured_image,
              datePublished: article.published_at ?? undefined,
              dateModified: article.updated_at ?? undefined,
              author: { "@type": "Person", name: article.author?.name },
              publisher: {
                "@type": "Organization",
                name: "Gorkhali Khabar",
                logo: { "@type": "ImageObject", url: defaultOpenGraphImage() },
              },
              mainEntityOfPage: { "@type": "WebPage", "@id": canonicalUrl(path) },
              articleSection: article.category.name,
              wordCount: article.word_count,
              timeRequired: `PT${article.reading_time}M`,
            }),
          }}
        />
        <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          <ArticleContent
            key={article.id}
            articleId={article.id}
            title={article.title}
            title_en={article.title_en}
            content={sanitizeArticleHtml(article.content)}
            content_en={article.content_en ? sanitizeArticleHtml(article.content_en) : null}
            excerpt={article.excerpt}
            excerpt_en={article.excerpt_en}
            featured_image={article.featured_image}
            ai_summary={article.ai_summary}
            category={{ ...article.category, color: article.category.color ?? "#07579B" }}
            author={article.author ?? {}}
            tags={article.tags}
            reading_time={article.reading_time}
            word_count={article.word_count}
            view_count={article.view_count}
            published_at={article.published_at}
            canonicalShareUrl={articleShareUrl(path)}
          />
          <aside className="mx-auto w-full min-w-0 max-w-xl space-y-6 lg:max-w-[300px]">
            <MgidSidebar key={article.id} />
            <AdSlot position="SIDEBAR" compactLabel />
            <Suspense fallback={null}><ArticleSidebar currentId={article.id} /></Suspense>
          </aside>
        </div>

        {/* Related articles */}
        <section className="mt-8 sm:mt-12">
          <Suspense
            fallback={
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <ArticleCardSkeleton key={i} />
                ))}
              </div>
            }
          >
            <RelatedArticles
              categorySlug={article.category.slug}
              excludeId={article.id}
            />
          </Suspense>
        </section>
      </main>
      <Footer />
    </>
  );
}
