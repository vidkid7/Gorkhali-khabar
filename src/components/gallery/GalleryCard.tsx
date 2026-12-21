import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { Image as ImageIcon, Camera } from "lucide-react";
import { publicContentPath } from "@/lib/public-articles";

interface GalleryCardProps {
  slug: string;
  title: string;
  coverImage?: string | null;
  imageCount: number;
}

export function GalleryCard({ slug, title, coverImage, imageCount }: GalleryCardProps) {
  return (
    <Link href={publicContentPath("/galleries", slug)} className="group block">
      <div
        className="media-card aspect-[4/3]"
      >
        {coverImage ? (
          <ImageWithFallback
            src={coverImage}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            sizes="(max-width: 639px) 100vw, (max-width: 767px) 50vw, (max-width: 1023px) 33vw, 280px"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ background: "var(--border)" }}
          >
            <ImageIcon className="h-10 w-10" />
          </div>
        )}

        {/* Image count badge */}
        <div className="absolute top-2 right-2 px-2 py-1 rounded-md text-xs font-bold bg-black/60 text-white inline-flex items-center gap-1">
          <Camera className="h-3.5 w-3.5" /> {imageCount || (coverImage ? 1 : 0)}
        </div>

        {/* Bottom gradient + title */}
        <div className="media-card-caption absolute inset-x-0 bottom-0">
          <p className="line-clamp-2 font-editorial text-base font-bold text-white">{title}</p>
        </div>
      </div>
    </Link>
  );
}
