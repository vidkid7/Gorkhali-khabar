"use client";

import { useState, useEffect } from "react";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { useParams } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { LightboxViewer } from "@/components/gallery/LightboxViewer";
import { decodePublicSlugParam } from "@/lib/public-articles";
import { PublicPageHeader } from "@/components/ui/PublicPageHeader";
import { EditorialEmptyState } from "@/components/ui/EditorialEmptyState";

export const dynamic = "force-dynamic";

interface GalleryImage {
  id: string;
  url: string;
  caption?: string | null;
}

interface GalleryData {
  id: string;
  title: string;
  title_en?: string | null;
  description?: string | null;
  cover_image?: string | null;
  images: GalleryImage[];
}

export default function GallerySlugPage() {
  const params = useParams();
  const slug = decodePublicSlugParam(params.slug as string);
  const [gallery, setGallery] = useState<GalleryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/v1/galleries/slug/${encodeURIComponent(slug)}`);
        const json = await res.json();
        if (json.success) setGallery(json.data);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  if (loading) {
    return (
      <>
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-6">
          <div className="text-center py-12" style={{ color: "var(--muted)" }}>
            लोड हुँदैछ...
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!gallery) {
    return (
      <>
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-6">
          <EditorialEmptyState title="ग्यालेरी भेटिएन" description="यो ग्यालेरी उपलब्ध छैन वा हटाइएको हुन सक्छ।" action={{ label: "फोटो ग्यालेरी", href: "/galleries" }} />
        </main>
        <Footer />
      </>
    );
  }

  const images = gallery.images.length || !gallery.cover_image
    ? gallery.images
    : [{ id: gallery.id, url: gallery.cover_image, caption: gallery.title }];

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
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4">
            {images.map((img, idx) => (
              <button
                key={img.id}
                onClick={() => setLightboxIndex(idx)}
                className="media-card group relative aspect-[4/3] cursor-pointer"
                style={{ background: "var(--border)" }}
              >
                <ImageWithFallback
                  src={img.url}
                  alt={img.caption || "Gallery image"}
                  fill
                  sizes="(max-width: 639px) 50vw, (max-width: 767px) 33vw, 25vw"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {img.caption && (
                  <div className="media-card-caption absolute inset-x-0 bottom-0 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
                    <p className="text-white text-xs line-clamp-2">{img.caption}</p>
                  </div>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-8"><EditorialEmptyState title="कुनै फोटो छैन" description="यस ग्यालेरीमा अहिले फोटो उपलब्ध छैन।" /></div>
        )}
      </main>
      <Footer />

      {lightboxIndex !== null && (
        <LightboxViewer
          images={images}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  );
}
