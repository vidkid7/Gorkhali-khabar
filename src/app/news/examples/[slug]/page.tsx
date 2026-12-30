import { RelatedArticles } from "@/components/articles/RelatedArticles";
import { ArticleSidebar } from "@/components/articles/ArticleSidebar";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleShare } from "@/components/articles/ArticleShare";
import { canonicalUrl } from "@/lib/seo";
import { SitePage } from "@/components/public/SitePage";
import { SampleStoryContent } from "@/components/public/SampleStories";
import { sampleStories } from "@/lib/sample-stories";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return sampleStories.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = sampleStories.find((item) => item.slug === slug);
  return { title: story ? `${story.title.ne} | Sample story` : "Sample story", robots: { index: false, follow: true } };
}

export default async function SampleStoryPage({ params }: Props) {
  const { slug } = await params;
  const story = sampleStories.find((item) => item.slug === slug);
  if (!story) notFound();

  return (
    <SitePage title={story.title} description={{
      ne: `काल्पनिक नमुना लेख। ${story.excerpt.ne}`,
      en: `Fictional sample story. ${story.excerpt.en}`,
    }}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-8">
          <SampleStoryContent story={story} />
          <div className="article-toolbar mx-auto max-w-3xl border-y border-border py-3">
            <ArticleShare title={story.title.ne} titleEn={story.title.en} url={canonicalUrl(`/news/examples/${story.slug}`)} />
          </div>
        </div>
        <aside className="article-rail mx-auto w-full max-w-xl"><ArticleSidebar /></aside>
      </div>
      <RelatedArticles />
    </SitePage>
  );
}
