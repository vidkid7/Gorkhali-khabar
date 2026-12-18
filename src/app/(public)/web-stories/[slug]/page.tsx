import { notFound } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { prisma } from "@/lib/prisma";
import { buildPublicWebStoryWhere } from "@/lib/public-web-stories";
import type { Prisma } from "@prisma/client";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
type Slide = { image?: string; image_url?: string; url?: string; title?: string; headline?: string; text?: string; description?: string };
function storySlides(value: Prisma.JsonValue): Slide[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is Prisma.JsonObject => !!item && typeof item === "object" && !Array.isArray(item)) as Slide[];
}
function slideImage(slide: Slide) {
  const image = slide.image ?? slide.image_url ?? slide.url;
  return typeof image === "string" ? image : null;
}

interface PageProps { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const story = await prisma.webStory.findFirst({ where: { ...buildPublicWebStoryWhere(), slug }, select: { title: true } });
  return { title: story?.title ?? "वेब स्टोरी" };
}

export default async function WebStoryDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const story = await prisma.webStory.findFirst({
    where: { ...buildPublicWebStoryWhere(), slug },
    include: { category: { select: { name: true } } },
  });
  if (!story) notFound();
  const slides = storySlides(story.slides);

  return <>
    <Header />
    <main className="public-page-shell mx-auto max-w-4xl px-4 py-8">
      <PublicPageHeader title={story.title} eyebrow={story.category?.name || "वेब स्टोरी"} breadcrumbs={[{ label: "गृहपृष्ठ", href: "/" }, { label: "वेब स्टोरी", href: "/web-stories" }, { label: story.title }]} />
      <div className="mt-8 space-y-6">
        {slides.map((slide, index) => {
          const heading = slide.title ?? slide.headline;
          const text = slide.text ?? slide.description;
          const image = slideImage(slide);
          return <article key={index} className="mx-auto max-w-2xl overflow-hidden rounded-xl border border-border bg-surface">
            {image && <div className="relative aspect-[9/16] max-h-[80vh] bg-surface-alt">
              <ImageWithFallback src={image} alt={heading || story.title} fill className="object-cover" sizes="(max-width: 767px) 100vw, 672px" />
            </div>}
            {(heading || text) && <div className="space-y-2 p-5">
              {heading && <h2 className="font-editorial text-xl font-bold leading-relaxed">{heading}</h2>}
              {text && <p className="whitespace-pre-line text-base leading-8 text-foreground">{text}</p>}
            </div>}
          </article>;
        })}
      </div>
      <div className="mt-8 text-center"><Link className="btn-secondary" href="/web-stories">सबै वेब स्टोरी हेर्नुहोस्</Link></div>
    </main>
    <Footer />
  </>;
}
