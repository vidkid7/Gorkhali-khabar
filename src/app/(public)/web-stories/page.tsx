import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";
import { prisma } from "@/lib/prisma";
import { buildPublicWebStoryWhere } from "@/lib/public-web-stories";
import type { Prisma } from "@prisma/client";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "वेब स्टोरी" };

type Slide = { image?: string; image_url?: string; url?: string; title?: string; headline?: string; text?: string; description?: string };
function firstSlideImage(slides: Prisma.JsonValue): string | null {
  if (!Array.isArray(slides) || !slides[0] || typeof slides[0] !== "object" || Array.isArray(slides[0])) return null;
  const slide = slides[0] as Slide;
  const image = slide.image ?? slide.image_url ?? slide.url;
  return typeof image === "string" ? image : null;
}

export default async function WebStoriesPage() {
  const stories = await prisma.webStory.findMany({
    where: buildPublicWebStoryWhere(),
    orderBy: { created_at: "desc" },
    include: { category: { select: { name: true } } },
  });

  return <>
    <Header />
    <main className="public-page-shell mx-auto max-w-6xl px-4 py-8">
      <PublicPageHeader title="वेब स्टोरी" eyebrow="छोटा दृश्य कथा" description="छोटा, दृश्यात्मक ढाँचामा प्रस्तुत समाचार र विशेष सामग्री।" breadcrumbs={[{ label: "गृहपृष्ठ", href: "/" }, { label: "वेब स्टोरी" }]} />
      {stories.length ? <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {stories.map((story) => <Link key={story.id} href={`/web-stories/${encodeURIComponent(story.slug)}`} className="group block overflow-hidden rounded-xl border border-border bg-surface transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <div className="relative aspect-[9/12] overflow-hidden bg-surface-alt">
            <ImageWithFallback src={firstSlideImage(story.slides) || "/images/placeholder-news.svg"} alt={story.title} fill className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 260px" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-12 text-white">
              {story.category?.name && <p className="mb-1 text-xs font-semibold">{story.category.name}</p>}
              <h2 className="line-clamp-3 font-editorial text-lg font-bold leading-relaxed">{story.title}</h2>
            </div>
          </div>
        </Link>)}
      </div> : <div className="mt-8"><EditorialEmptyState title="कुनै वेब स्टोरी छैन" description="प्रकाशित वेब स्टोरीहरू यहाँ देखिनेछन्।" action={{ label: "गृहपृष्ठमा फर्कनुहोस्", href: "/" }} /></div>}
    </main>
    <Footer />
  </>;
}
