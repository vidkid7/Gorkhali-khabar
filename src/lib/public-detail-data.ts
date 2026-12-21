import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { buildPublicArticleWhere, decodePublicSlugParam } from "@/lib/public-articles";

export const publicArticleListSelect = {
  id: true,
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

export async function findPublicArticle(slug: string) {
  const article = await prisma.article.findFirst({
    where: { slug: decodePublicSlugParam(slug), ...buildPublicArticleWhere({}) },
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
    where: { slug: decodePublicSlugParam(slug), is_active: true },
  });
}

export function findPublicLiveBlog(slug: string) {
  return prisma.liveBlog.findFirst({
    where: { slug, status: { in: ["LIVE", "ENDED"] } },
    include: {
      posts: {
        orderBy: [{ published_at: "desc" }, { created_at: "desc" }],
        include: { author: { select: { id: true, name: true, image: true } } },
      },
    },
  });
}
