import type { Prisma } from "@prisma/client";

export const publicReelWhere = {
  is_active: true,
  video_url: { notIn: ["/videos/demo-reel.mp4", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"] },
} satisfies Prisma.ReelWhereInput;

export const publicLiveBlogWhere = {
  status: { in: ["LIVE", "ENDED"] },
  NOT: { slug: "demo-community-festival" },
} satisfies Prisma.LiveBlogWhereInput;

const galleryPlaceholder = "/images/placeholder-news.svg";
const placeholderHost = "picsum.photos";

export const publicGalleryImageWhere = {
  NOT: [
    { url: { in: ["", galleryPlaceholder] } },
    { url: { contains: placeholderHost, mode: "insensitive" } },
  ],
} satisfies Prisma.GalleryImageWhereInput;

export const publicGalleryWhere = {
  is_active: true,
  OR: [
    { images: { some: publicGalleryImageWhere } },
    {
      cover_image: { not: null },
      NOT: [
        { cover_image: { in: ["", galleryPlaceholder] } },
        { cover_image: { contains: placeholderHost, mode: "insensitive" } },
      ],
    },
  ],
} satisfies Prisma.GalleryWhereInput;

export function publicGalleryCover(cover: string | null, firstPhoto?: string): string | null {
  const url = cover?.trim();
  return url && url !== galleryPlaceholder && !url.toLowerCase().includes(placeholderHost)
    ? url
    : firstPhoto ?? null;
}
