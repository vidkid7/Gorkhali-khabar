"use client";

import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { ReelsCarousel } from "./ReelsCarousel";
import { GalleryCard } from "@/components/gallery/GalleryCard";
import type { HomeGallery, HomeReel } from "@/lib/home-api";

export function MediaHighlights({ reels, galleries }: { reels: HomeReel[]; galleries: HomeGallery[] }) {
  const visibleReels = useSiteConfig().config.features_reels !== false ? reels : [];
  const visibleGalleries = galleries.length >= 3 ? galleries : [];
  if (!visibleReels.length && !visibleGalleries.length) return null;
  return (
    <section className="space-y-5">
      {visibleReels.length ? <ReelsCarousel reels={visibleReels} /> : null}
      {visibleGalleries.length ? (
        <div className="media-gallery">
          <h3 className="media-gallery__title">फोटो ग्यालेरी</h3>
          <div className="media-gallery__track">
          {visibleGalleries.slice(0, 4).map((gallery) => (
            <GalleryCard key={gallery.id} slug={gallery.slug} title={gallery.title} coverImage={gallery.cover_image} imageCount={gallery.images?.length ?? 0} />
          ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
