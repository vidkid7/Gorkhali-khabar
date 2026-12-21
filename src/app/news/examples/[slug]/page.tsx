import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleShare } from "@/components/articles/ArticleShare";
import { canonicalUrl } from "@/lib/seo";
import { SitePage } from "@/components/public/SitePage";
import { SampleStoryContent } from "@/components/public/SampleStories";
import { sampleStories } from "@/lib/sample-stories";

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
      <SampleStoryContent story={story} />
      <div className="article-toolbar mx-auto max-w-3xl border-y border-border py-3">
        <ArticleShare title={story.title.ne} titleEn={story.title.en} url={canonicalUrl(`/news/examples/${story.slug}`)} />
      </div>
    </SitePage>
  );
}
