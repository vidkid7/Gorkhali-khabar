import { notFound } from "next/navigation";
import { cache } from "react";
import type { Metadata } from "next";
import { getArchiveSuggestions, getCategoryArticles, getPublicCategories } from "@/lib/category-archive";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { decodePublicSlugParam } from "@/lib/public-articles";
import { CategoryDiscovery } from "@/components/categories/CategoryDiscovery";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { canonicalUrl, defaultOpenGraphImage } from "@/lib/seo";
import { readPagination } from "@/lib/pagination";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

const PAGE_SIZE = 12;

const getCategory = cache(async (slug: string) => {
  const categories = await getPublicCategories();
  return categories.find((category) => category.slug === slug) ?? null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = decodePublicSlugParam((await params).slug);
  const category = await getCategory(slug);
  if (!category) return { title: "Not Found" };

  const title = category.name_en
    ? `${category.name} | ${category.name_en}`
    : `${category.name}`;
  const description =
    category.description ||
    `${category.name} सम्बन्धी ताजा समाचार, लेख र अपडेटहरू - Gorkhali Khabar`;
  const url = canonicalUrl(`/categories/${category.slug}`);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: category.name,
      description,
      url,
      images: [defaultOpenGraphImage()],
    },
    twitter: {
      card: "summary_large_image",
      title: category.name,
      description,
      images: [defaultOpenGraphImage()],
    },
  };
}

export default async function CategoryArchivePage({
  params,
  searchParams,
}: Props) {
  const slug = decodePublicSlugParam((await params).slug);
  const { page: pageParam } = await searchParams;
  const { page } = readPagination(new URLSearchParams({ page: pageParam ?? "1" }), PAGE_SIZE);

  const category = await getCategory(slug);
  if (!category) notFound();
  const { articles, total, totalPages } = await getCategoryArticles(category.slug, page, PAGE_SIZE);

  if (page > Math.max(1, totalPages)) notFound();
  const [suggestions, topics] = await Promise.all([getArchiveSuggestions(slug, !total), getPublicCategories()]);
  const cards = total ? articles : suggestions;

  return (
    <>
      <Header />
      <main className="category-archive public-page-shell mx-auto w-full max-w-7xl px-4 py-6 pb-safe">
        <header className="border-b border-border pb-3">
          <nav className="mb-2 flex gap-2 text-sm text-muted" aria-label="Breadcrumb">
            <Link href="/">गृहपृष्ठ</Link> / <Link href="/categories">सबै वर्गहरू</Link>
          </nav>
          <div className="flex flex-wrap items-baseline gap-x-3 border-l-4 pl-3" style={{ borderColor: category.color ?? "#07579B" }}>
            <h1 className="text-2xl font-bold sm:text-3xl">{category.name}</h1>
            {category.name_en && <span className="text-sm text-muted">{category.name_en}</span>}
            <span className="ml-auto text-sm text-muted">{total} समाचार</span>
          </div>
          {category.description && <p className="mt-2 text-muted">{category.description}</p>}
        </header>

        {!total && (
          <div className="mt-5">
            <p className="text-muted">यस वर्गमा हाल प्रकाशित समाचार छैन।</p>
            {cards.length > 0 && <h2 className="rail-title mt-6">अन्य वर्गका ताजा समाचार</h2>}
            <Link href="/news" className="text-primary hover:underline">सबै समाचार</Link>
          </div>
        )}
        <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(article => (
            <ArticleCard key={article.id} {...article} author={article.author ?? {}}
              category={{ ...article.category, color: article.category.color ?? "#07579B" }} variant="archive" calendarDate />
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 mt-10">
            {page > 1 && (
              <Link
                href={`/categories/${slug}?page=${page - 1}`}
                className="btn-secondary text-sm"
              >
                <ArrowLeft className="inline h-3.5 w-3.5" /> अघिल्लो
              </Link>
            )}
            <span className="text-sm text-muted px-4">
              {page} / {totalPages}
            </span>
            {page < totalPages && (
              <Link
                href={`/categories/${slug}?page=${page + 1}`}
                className="btn-secondary text-sm"
              >
                अर्को <ArrowRight className="inline h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        )}
        <div className="mt-10">
          <CategoryDiscovery articles={total ? suggestions : []} topics={topics} activeSlug={slug} accentColor={category.color ?? "#07579B"} />
        </div>
      </main>
      <Footer />
    </>
  );
}
