import type { Prisma } from "@prisma/client";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const TAG_ARCHIVE_PAGE_SIZE = 12;

async function loadPublicTag(slug: string) {
  return prisma.tag.findUnique({
    where: { slug },
    select: { id: true, name: true, name_en: true, slug: true },
  });
}

const getCachedPublicTag = unstable_cache(
  loadPublicTag,
  ["public-tag-v1"],
  { revalidate: 60, tags: ["public-tags"] },
);

export const getPublicTag = cache((slug: string) => getCachedPublicTag(slug));

async function loadPublicTagArticles(
  tagSlug: string,
  page: number,
  pageSize = TAG_ARCHIVE_PAGE_SIZE,
) {
  const where: Prisma.ArticleWhereInput = {
    status: "PUBLISHED",
    tags: { some: { tag: { slug: tagSlug } } },
  };
  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { published_at: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        title_en: true,
        excerpt: true,
        excerpt_en: true,
        featured_image: true,
        reading_time: true,
        published_at: true,
        view_count: true,
        comment_count: true,
        category: { select: { name: true, name_en: true, slug: true, color: true } },
        author: { select: { name: true } },
      },
    }),
    prisma.article.count({ where }),
  ]);

  return {
    articles,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

const getCachedPublicTagArticles = unstable_cache(
  loadPublicTagArticles,
  ["public-tag-articles-v1"],
  { revalidate: 30, tags: ["public-tag-articles"] },
);

export function getPublicTagArticles(
  tagSlug: string,
  page: number,
  pageSize = TAG_ARCHIVE_PAGE_SIZE,
) {
  return getCachedPublicTagArticles(tagSlug, page, pageSize);
}
