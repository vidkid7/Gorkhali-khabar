import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

export function HomeImages({ story, alt = "", sizes, priority = false }: {
  story: { featured_image?: string | null; homepage_second_image?: string | null };
  alt?: string;
  sizes: string;
  priority?: boolean;
}) {
  const { featured_image: first, homepage_second_image: second } = story;
  const sources = first && second && first !== second ? [first, second] : [first || "/images/placeholder-news.svg"];
  return (
    <span className="absolute inset-0 flex gap-0.5">
      {sources.map((src, i) => (
        <span key={src} className="relative min-w-0 flex-1">
          <ImageWithFallback src={src} alt={i ? "" : alt} fill sizes={sizes} priority={priority} className="object-cover" />
        </span>
      ))}
    </span>
  );
}
