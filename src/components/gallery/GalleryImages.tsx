"use client";

import { useState } from "react";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { LightboxViewer } from "@/components/gallery/LightboxViewer";

interface GalleryImage {
  id: string;
  url: string;
  caption?: string | null;
}

export function GalleryImages({ images }: { images: GalleryImage[] }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <>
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
