import Link from "next/link";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";
import { Clapperboard, Play, Eye } from "lucide-react";
import { publicContentPath } from "@/lib/public-articles";

interface ReelCardProps {
  slug: string;
  title: string;
  thumbnail?: string | null;
  viewCount: number;
}

export function ReelCard({ slug, title, thumbnail, viewCount }: ReelCardProps) {
  return (
    <Link href={publicContentPath("/reels", slug)} className="group block">
      <div
        className="media-card aspect-[9/16]"
      >
        {thumbnail ? (
          <ImageWithFallback
            src={thumbnail}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            sizes="(max-width: 639px) 50vw, (max-width: 767px) 33vw, (max-width: 1023px) 25vw, 235px"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ background: "var(--border)" }}
          >
            <Clapperboard className="h-10 w-10" />
          </div>
        )}

        {/* Play button overlay */}
        <div className="absolute left-3 top-3" aria-hidden="true">
          <div className="reel-play grid size-9 place-items-center rounded-full sm:size-10">
            <Play className="ml-0.5 size-4 fill-current" />
          </div>
        </div>

        {/* Bottom gradient + info */}
        <div className="media-card-caption absolute inset-x-0 bottom-0">
          <p className="line-clamp-2 font-editorial text-sm font-bold text-white sm:text-base">{title}</p>
          <p className="text-white/70 text-xs mt-1 inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" /> {viewCount.toLocaleString()} views
          </p>
        </div>
      </div>
    </Link>
  );
}
