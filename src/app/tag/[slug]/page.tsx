import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";
import { canonicalUrl, defaultOpenGraphImage } from "@/lib/seo";
import { getPublicTag, getPublicTagArticles } from "@/lib/tag-archive";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

const PAGE_SIZE = 12;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getPublicTag(slug);
  if (!tag) return { title: "Not Found" };

  const title = tag.name_en ? `#${tag.name} | ${tag.name_en}` : `#${tag.name}`;
  const description = `${tag.name} सम्बन्धी ताजा समाचार, लेख र अपडेटहरू - Gorkhali Khabar`;
  const url = canonicalUrl(`/tag/${tag.slug}`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [defaultOpenGraphImage()] },
    twitter: { card: "summary_large_image", title, description, images: [defaultOpenGraphImage()] },
  };
}

export default async function TagArchivePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page: pageParam } = await searchParams;
  const parsedPage = Number.parseInt(pageParam ?? "1", 10);
  const page = Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;

  const tag = await getPublicTag(slug);
  if (!tag) notFound();
  const { articles, total, totalPages } = await getPublicTagArticles(tag.slug, page, PAGE_SIZE);

  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto max-w-7xl px-4 py-8 pb-safe">
        <PublicPageHeader
          title={`#${tag.name}`}
          eyebrow={tag.name_en || undefined}
          countLabel={`${total} ${total === 1 ? "article" : "articles"}`}
          breadcrumbs={[{ label: "गृहपृष्ठ", href: "/" }, { label: `#${tag.name}` }]}
        />
        {articles.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => <ArticleCard key={article.id} {...article} />)}
          </div>
        ) : (
          <div className="mt-8">
            <EditorialEmptyState title="कुनै समाचार भेटिएन" description="यो ट्यागमा अहिले प्रकाशित समाचार छैन।" action={{ label: "गृहपृष्ठमा फर्कनुहोस्", href: "/" }} />
          </div>
        )}
        {totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
            {page > 1 && <Link href={`/tag/${encodeURIComponent(slug)}?page=${page - 1}`} className="btn-secondary text-sm"><ArrowLeft className="inline h-3.5 w-3.5" /> अघिल्लो</Link>}
            <span className="px-3 text-sm text-muted" aria-current="page">{page} / {totalPages}</span>
            {page < totalPages && <Link href={`/tag/${encodeURIComponent(slug)}?page=${page + 1}`} className="btn-secondary text-sm">अर्को <ArrowRight className="inline h-3.5 w-3.5" /></Link>}
          </nav>
        )}
      </main>
      <Footer />
    </>
  );
}
