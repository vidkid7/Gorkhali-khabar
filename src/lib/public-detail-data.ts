import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { publicGalleryCover, publicGalleryImageWhere, publicGalleryWhere, publicLiveBlogWhere, publicReelWhere } from "@/lib/public-media";
import { buildPublicArticleWhere, decodePublicSlugParam } from "@/lib/public-articles";

export const publicArticleListSelect = {
  id: true,
  short_id: true,
  slug: true,
  title: true,
  title_en: true,
  excerpt: true,
  excerpt_en: true,
  featured_image: true,
  reading_time: true,
  view_count: true,
  comment_count: true,
  published_at: true,
  category: {
    select: { id: true, name: true, name_en: true, slug: true, color: true },
  },
  author: { select: { name: true } },
} satisfies Prisma.ArticleSelect;

export async function findPublicArticle(key: string | number) {
  const match = typeof key === "number" ? { short_id: key } : { slug: decodePublicSlugParam(key) };
  const article = await prisma.article.findFirst({
    where: { ...match, ...buildPublicArticleWhere({}) },
    include: {
      category: { select: { id: true, name: true, name_en: true, slug: true, color: true } },
      author: { select: { id: true, name: true, image: true } },
      tags: { include: { tag: { select: { id: true, name: true, name_en: true, slug: true } } } },
    },
  });
  if (!article) return null;

  const { tags, ...details } = article;
  return { ...details, tags: tags.map(({ tag }) => tag) };
}

export function findPublicReel(slug: string) {
  return prisma.reel.findUnique({
    where: { slug: decodePublicSlugParam(slug), ...publicReelWhere },
  });
}

export async function findPublicGallery(key: { id: string } | { slug: string }) {
  const gallery = await prisma.gallery.findUnique({
    where: { ...key, ...publicGalleryWhere },
    include: { images: { where: publicGalleryImageWhere, orderBy: { sort_order: "asc" } } },
  });
  if (!gallery) return null;

  return {
    ...gallery,
    cover_image: publicGalleryCover(gallery.cover_image, gallery.images[0]?.url),
    _count: { images: gallery.images.length },
  };
}

export function findPublicLiveBlog(slug: string) {
  return prisma.liveBlog.findFirst({
    where: { slug, ...publicLiveBlogWhere },
    include: {
      posts: {
        orderBy: [{ published_at: "desc" }, { created_at: "desc" }],
        include: { author: { select: { id: true, name: true, image: true } } },
      },
    },
  });
}
