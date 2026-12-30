import type { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { buildPublicArticleWhere } from "@/lib/public-articles";
import { RelatedStories } from "./RelatedStories";

const getRelated = unstable_cache(async (categorySlug: string, excludeId: string) => {
  const where = { ...buildPublicArticleWhere({}), published_at: { lte: new Date() }, id: { not: excludeId } };
  const fields = {
    select: { id: true, short_id: true, slug: true, title: true, title_en: true, featured_image: true, published_at: true },
    orderBy: [{ view_count: "desc" }, { published_at: "desc" }, { short_id: "desc" }],
    take: 8,
  } satisfies Prisma.ArticleFindManyArgs;
  const related = categorySlug ? await prisma.article.findMany({
    ...fields, where: { ...where, category: { slug: categorySlug } },
  }) : [];
  if (related.length === 8) return related;
  const more = await prisma.article.findMany({
    ...fields,
    where: { ...where, id: { notIn: [excludeId, ...related.map(item => item.id)] } },
    take: 8 - related.length,
  });
  return [...related, ...more];
}, ["public-related-articles-v3"], { revalidate: 60, tags: ["public-articles"] });

export async function RelatedArticles({ categorySlug = "", excludeId = "" }: { categorySlug?: string; excludeId?: string }) {
  const stories = await getRelated(categorySlug, excludeId).catch(error => {
    console.error("Related stories unavailable", error);
    return [];
  });
  return <RelatedStories stories={stories} />;
}
