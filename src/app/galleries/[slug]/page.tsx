import { notFound } from "next/navigation";
import { GalleryImages } from "@/components/gallery/GalleryImages";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";
import { decodePublicSlugParam } from "@/lib/public-articles";
import { findPublicGallery } from "@/lib/public-detail-data";

export const dynamic = "force-dynamic";

export default async function GallerySlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const gallery = await findPublicGallery({ slug: decodePublicSlugParam(slug) });
  if (!gallery) notFound();

  const images = gallery.images.length || !gallery.cover_image
    ? gallery.images
    : [{ id: gallery.id, url: gallery.cover_image, caption: gallery.title, caption_en: gallery.title_en }];

  return (
    <>
      <Header />
      <main className="public-page-shell mx-auto max-w-6xl px-3 py-6 sm:px-4 sm:py-10">
        <PublicPageHeader title={gallery.title} eyebrow={gallery.title_en || "Photo Gallery"} description={gallery.description} breadcrumbs={[{ label: "फोटो ग्यालेरी", href: "/galleries" }, { label: gallery.title }]} />
        <div className="mt-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <span className="rounded-full bg-accent/10 px-3 py-1 text-accent">{images.length} फोटो</span>
          <span>•</span>
          <span>Gorkhali Khabar</span>
        </div>

        {images.length > 0 ? (
          <GalleryImages images={images} />
        ) : (
          <div className="mt-8"><EditorialEmptyState title="कुनै फोटो छैन" description="यस ग्यालेरीमा अहिले फोटो उपलब्ध छैन।" /></div>
        )}
      </main>
      <Footer />
    </>
  );
}
