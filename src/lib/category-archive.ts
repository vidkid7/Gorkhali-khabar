import { unstable_cache } from "next/cache";
import { publicArticleListSelect } from "@/lib/public-detail-data";
import { buildPublicArticleWhere } from "@/lib/public-articles";
import { prisma } from "@/lib/prisma";

async function loadPublicCategories() {
  return prisma.category.findMany({
    where: { is_active: true },
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      name_en: true,
      slug: true,
      description: true,
      color: true,
    },
  });
}

const getCachedPublicCategories = unstable_cache(
  loadPublicCategories,
  ["public-categories-v1"],
  { revalidate: 60, tags: ["public-categories"] },
);

export function getPublicCategories() {
  return getCachedPublicCategories();
}

// Read the current page directly so publishing on another host cannot leave a stale archive.
export async function getCategoryArticles(category: string, page: number, pageSize: number) {
  const where = buildPublicArticleWhere({ category });
  const [rows, total] = await Promise.all([
    prisma.article.findMany({
      where,
      select: publicArticleListSelect,
      orderBy: [{ published_at: { sort: "desc", nulls: "last" } }, { short_id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.article.count({ where }),
  ]);
  return {
    articles: rows.map(article => ({
      ...article,
      category: { ...article.category, color: article.category.color ?? "#07579B" },
      author: article.author ?? {},
    })),
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getArchiveSuggestions(slug: string, empty: boolean) {
  return prisma.article.findMany({
    where: empty
      ? { ...buildPublicArticleWhere({}), category: { is_active: true } }
      : { ...buildPublicArticleWhere({ category: slug }), view_count: { gt: 0 } },
    select: publicArticleListSelect,
    orderBy: [
      ...(!empty ? [{ view_count: "desc" as const }] : []),
      { published_at: { sort: "desc", nulls: "last" } }, { short_id: "desc" },
    ],
    take: empty ? 4 : 3,
  });
}
