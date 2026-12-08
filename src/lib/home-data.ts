import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { HomeArticle, HomePayload, HomepageSection } from "@/lib/home-api";

const categoryLimits: Record<string, number> = {
  samachar: 5,
  feature: 5,
  "cover-story": 4,
  samaj: 4,
  manoranjan: 4,
  world: 4,
  swasthya: 4,
  shiksha: 4,
  bichar: 5,
  prabidhi: 5,
  antarvaarta: 5,
  khelkud: 5,
  antarrashtriya: 4,
  bichitra: 4,
  sahitya: 4,
  saptaahanta: 4,
  rajniti: 5,
  arthatantra: 5,
  video: 5,
  "photo-gallery": 4,
};

const provinceSlugs: Record<string, string> = {
  "bagmati-pradesh": "bagmati",
  "koshi-pradesh": "koshi",
  "madhesh-pradesh": "madhesh",
  "gandaki-pradesh": "gandaki",
  "lumbini-pradesh": "lumbini",
  "karnali-pradesh": "karnali",
  "sudurpaschim-pradesh": "sudurpaschim",
};

const articleInclude = {
  category: { select: { id: true, name: true, name_en: true, slug: true, color: true } },
  author: { select: { name: true } },
} as const;

type IncludedArticle = Prisma.ArticleGetPayload<{ include: typeof articleInclude }>;

const publicArticleWhere = {
  status: "PUBLISHED",
  published_at: { not: null },
} satisfies Prisma.ArticleWhereInput;

function toHomeArticle(article: IncludedArticle): HomeArticle {
  return {
    ...article,
    published_at: article.published_at?.toISOString() ?? null,
  };
}

export async function getPublicHomePayload(): Promise<HomePayload> {
  const now = new Date();
  const recentSince = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const olderThan = new Date(now.getTime() - 12 * 60 * 60 * 1000);
  const categoryEntries = await Promise.all(
    Object.entries(categoryLimits).map(async ([slug, take]) => {
      const articles = await prisma.article.findMany({
        where: { ...publicArticleWhere, category: { slug } },
        include: articleInclude,
        orderBy: { published_at: "desc" },
        take,
      });
      return [slug, articles.map(toHomeArticle)] as const;
    }),
  );

  const [
    featured,
    trending,
    mostCommented,
    olderArticles,
    editorPicks,
    latestUpdates,
    opinion,
    provinceArticles,
    breakingNews,
    matches,
    reels,
    galleries,
  ] = await Promise.all([
    prisma.article.findMany({
      where: { ...publicArticleWhere, is_featured: true },
      include: articleInclude,
      orderBy: { published_at: "desc" },
      take: 5,
    }),
    prisma.article.findMany({
      where: { ...publicArticleWhere, published_at: { gte: recentSince } },
      include: articleInclude,
      orderBy: { view_count: "desc" },
      take: 5,
    }),
    prisma.article.findMany({
      where: { ...publicArticleWhere, published_at: { gte: recentSince } },
      include: articleInclude,
      orderBy: { comment_count: "desc" },
      take: 5,
    }),
    prisma.article.findMany({
      where: { ...publicArticleWhere, published_at: { lte: olderThan } },
      include: articleInclude,
      orderBy: { view_count: "desc" },
      take: 6,
    }),
    prisma.article.findMany({
      where: { ...publicArticleWhere, is_featured: true },
      include: articleInclude,
      orderBy: { published_at: "desc" },
      skip: 5,
      take: 3,
    }),
    prisma.article.findMany({
      where: publicArticleWhere,
      include: articleInclude,
      orderBy: { published_at: "desc" },
      take: 8,
    }),
    prisma.article.findMany({
      where: { ...publicArticleWhere, category: { slug: "bichar" } },
      include: articleInclude,
      orderBy: { published_at: "desc" },
      take: 6,
    }),
    prisma.article.findMany({
      where: {
        ...publicArticleWhere,
        category: { slug: { in: Object.keys(provinceSlugs) } },
      },
      include: articleInclude,
      orderBy: { published_at: "desc" },
      take: 35,
    }),
    prisma.breakingNews.findMany({
      where: {
        is_active: true,
        OR: [{ expires_at: null }, { expires_at: { gt: now } }],
        AND: [{ OR: [{ article_id: null }, { article: { status: "PUBLISHED" } }] }],
      },
      include: { article: { select: { slug: true } } },
      orderBy: { created_at: "desc" },
      take: 10,
    }),
    prisma.match.findMany({
      where: { status: { in: ["LIVE", "COMPLETED", "UPCOMING"] } },
      include: {
        home_team: { select: { id: true, name: true, name_en: true } },
        away_team: { select: { id: true, name: true, name_en: true } },
        tournament: { select: { id: true, name: true, name_en: true } },
      },
      orderBy: { match_date: "desc" },
      take: 4,
    }),
    prisma.reel.findMany({
      where: { is_active: true },
      orderBy: { created_at: "desc" },
      take: 10,
    }),
    prisma.gallery.findMany({
      where: { is_active: true },
      include: { images: { select: { id: true } } },
      orderBy: { created_at: "desc" },
      take: 4,
    }),
  ]);

  const provinceGroups: Record<string, HomeArticle[]> = Object.fromEntries(
    Object.values(provinceSlugs).map((key) => [key, []]),
  );
  for (const article of provinceArticles) {
    const key = provinceSlugs[article.category.slug];
    if (key) provinceGroups[key].push(toHomeArticle(article));
  }

  return {
    breakingNews,
    featured: featured.map(toHomeArticle),
    categoryGroups: Object.fromEntries(categoryEntries),
    trending: trending.map(toHomeArticle),
    mostCommented: mostCommented.map(toHomeArticle),
    reels,
    matches,
    olderArticles: olderArticles.map(toHomeArticle),
    editorPicks: editorPicks.map(toHomeArticle),
    provinceGroups,
    latestUpdates: latestUpdates.map(toHomeArticle),
    opinion: opinion.map(toHomeArticle),
    mediaHighlights: { reels: reels.slice(0, 6), galleries },
  };
}

export async function getActiveHomepageSections(): Promise<HomepageSection[]> {
  const sections = await prisma.homepageSection.findMany({
    where: { is_active: true },
    orderBy: { sort_order: "asc" },
  });
  return sections.map((section) => ({
    ...section,
    layout: section.layout as HomepageSection["layout"],
  }));
}
