import { sanitizeCommentHtml } from "@/lib/html";
import type { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { publicGalleryCover, publicGalleryImageWhere, publicGalleryWhere, publicReelWhere } from "@/lib/public-media";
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

type IncludedArticle = Prisma.ArticleGetPayload<{ include: typeof articleInclude; omit: { content: true; content_en: true } }>
  & { content?: string; content_en?: string | null };

type CategoryArticleRow = {
  short_id: number;
  id: string;
  title: string;
  title_en: string | null;
  slug: string;
  excerpt: string | null;
  excerpt_en: string | null;
  featured_image: string | null;
  homepage_second_image: string | null;
  reading_time: number | null;
  published_at: Date;
  view_count: number;
  comment_count: number;
  category_slug: string;
  category_name: string;
  category_name_en: string | null;
  category_color: string;
  author_name: string | null;
  category_rank: number;
  lead_intro: string | null;
};

const newest = [{ published_at: "desc" }, { short_id: "desc" }] satisfies Prisma.ArticleOrderByWithRelationInput[];

const publicArticleWhere = {
  show_on_homepage: true,
  status: "PUBLISHED",
  published_at: { not: null },
  NOT: [
    { title: { contains: "नमुना समाचार" } },
    { slug: { startsWith: "demo-" } },
  ],
} satisfies Prisma.ArticleWhereInput;

function previewText(excerpt: string | null, intro?: string | null) {
  if (excerpt?.trim()) return excerpt.trim();
  if (!intro) return null;
  const text = sanitizeCommentHtml(intro.slice(0, 1024).replace(/<\/p>/gi, " "))
    .replace(/&nbsp;/gi, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return text.length > 240 ? text.slice(0, 240).replace(/\s+\S*$/, "") + "…" : text;
}

function isDemoHomepageArticle(article: { slug: string; title: string }) {
  return article.slug.startsWith("demo-") || article.title.includes("नमुना समाचार");
}

function toCategoryHomeArticle(article: CategoryArticleRow): HomeArticle {
  return {
    id: article.id,
    short_id: article.short_id,
    title: article.title,
    title_en: article.title_en,
    slug: article.slug,
    excerpt: previewText(article.excerpt, article.lead_intro),
    excerpt_en: article.excerpt_en,
    featured_image: article.featured_image,
    homepage_second_image: article.homepage_second_image,
    reading_time: article.reading_time,
    published_at: article.published_at.toISOString(),
    view_count: article.view_count,
    comment_count: article.comment_count,
    category: {
      name: article.category_name,
      name_en: article.category_name_en,
      slug: article.category_slug,
      color: article.category_color,
    },
    author: { name: article.author_name },
  };
}

async function loadPublicHomePayload(mode: "page" | "api"): Promise<HomePayload> {
  const api = mode === "api";
  function toHomeArticle(article: IncludedArticle): HomeArticle {
    const { content, content_en, ...summary } = article;
    return {
      ...(api ? article : summary),
      excerpt: previewText(article.excerpt, article.homepage_position || article.is_featured ? content : null),
      excerpt_en: previewText(article.excerpt_en, article.homepage_position || article.is_featured ? content_en : null),
      published_at: article.published_at?.toISOString() ?? null,
    };
  }

  const now = new Date();
  const recentSince = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const olderThan = new Date(now.getTime() - 12 * 60 * 60 * 1000);

  // One ranked query replaces 20 category-specific round trips. Homepage
  // data is on the hot path for every visit, so keep each card list to its
  // existing per-category limit and avoid returning article bodies.
  const categoryArticlesQuery = prisma.$queryRaw<CategoryArticleRow[]>`
    WITH ranked_articles AS (
      SELECT
        a."id",
        a."short_id",
        a."title",
        a."title_en",
        a."slug",
        a."excerpt",
        a."excerpt_en",
        a."featured_image",
        a."homepage_second_image",
        a."reading_time",
        a."published_at",
        a."view_count",
        a."comment_count",
        c."slug" AS category_slug,
        c."name" AS category_name,
        c."name_en" AS category_name_en,
        c."color" AS category_color,
        u."name" AS author_name,
        ROW_NUMBER() OVER (
          PARTITION BY c."slug"
          ORDER BY a."published_at" DESC, a."short_id" DESC
        )::int AS category_rank
      FROM "articles" a
      INNER JOIN "categories" c ON c."id" = a."category_id"
      INNER JOIN "users" u ON u."id" = a."author_id"
      WHERE a."status" = 'PUBLISHED' AND a."show_on_homepage"
        AND a."published_at" <= ${now}
        AND a."title" NOT LIKE '%नमुना समाचार%'
        AND a."slug" NOT LIKE 'demo-%'
        AND c."is_active"
    )
    SELECT ranked_articles.*,
      CASE WHEN category_rank = 1 AND NULLIF(trim(excerpt), '') IS NULL THEN
        (SELECT left(content, 1024) FROM "articles" WHERE id = ranked_articles.id)
      END AS lead_intro
    FROM ranked_articles
    WHERE category_rank <= 6
    ORDER BY category_slug, category_rank
  `;

  const [
    categoryRows,
    featured,
    trending,
    mostRead,
    mostCommented,
    olderArticles,
    latestUpdates,
    provinceArticles,
    breakingNews,
    matches,
    reels,
    galleries,
  ] = await Promise.all([
    categoryArticlesQuery,
    prisma.article.findMany({
      where: { ...publicArticleWhere, published_at: { lte: now }, OR: [{ homepage_position: { not: null } }, { is_featured: true }] },
      include: articleInclude,
      orderBy: [{ homepage_position: { sort: "asc", nulls: "last" } }, ...newest],
      take: 7,
    }),
    api ? prisma.article.findMany({
      where: { ...publicArticleWhere, view_count: { gt: 0 }, published_at: { gte: recentSince, lte: now } },
      include: articleInclude,
      orderBy: { view_count: "desc" },
      take: 5,
    }) : [],
    api ? prisma.article.findMany({
      where: { ...publicArticleWhere, view_count: { gt: 0 }, published_at: { lte: now } },
      include: articleInclude,
      orderBy: [{ view_count: "desc" }, { published_at: "desc" }],
      take: 5,
    }) : [],
    api ? prisma.article.findMany({
      where: { ...publicArticleWhere, comment_count: { gt: 0 }, published_at: { gte: recentSince, lte: now } },
      include: articleInclude,
      orderBy: { comment_count: "desc" },
      take: 5,
    }) : [],
    prisma.article.findMany({
      where: { ...publicArticleWhere, published_at: { lte: olderThan } },
      include: articleInclude,
      orderBy: newest,
      take: 6,
    }),
    prisma.article.findMany({
      where: { ...publicArticleWhere, published_at: { lte: now } },
      include: articleInclude,
      omit: api ? undefined : { content: true, content_en: true },
      orderBy: newest,
      take: api ? 9 : 8,
    }),
    prisma.article.findMany({
      where: {
        ...publicArticleWhere,
        published_at: { lte: now },
        category: { slug: { in: Object.keys(provinceSlugs) } },
      },
      include: articleInclude,
      orderBy: newest,
      take: 35,
    }),
    prisma.breakingNews.findMany({
      where: {
        is_active: true,
        OR: [{ expires_at: null }, { expires_at: { gt: now } }],
        AND: [{ OR: [{ article_id: null }, { article: { ...publicArticleWhere, published_at: { lte: now } } }] }],
      },
      include: { article: { select: { slug: true, short_id: true } } },
      orderBy: { created_at: "desc" },
      take: 10,
    }),
    api ? prisma.match.findMany({
      where: { status: { in: ["LIVE", "COMPLETED", "UPCOMING"] } },
      include: {
        home_team: { select: { id: true, name: true, name_en: true } },
        away_team: { select: { id: true, name: true, name_en: true } },
        tournament: { select: { id: true, name: true, name_en: true } },
      },
      orderBy: { match_date: "desc" },
      take: 4,
    }) : [],
    prisma.reel.findMany({
      where: publicReelWhere,
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      take: 10,
    }),
    prisma.gallery.findMany({
      where: publicGalleryWhere,
      include: {
        images: {
          where: publicGalleryImageWhere,
          orderBy: { sort_order: "asc" },
          select: { id: true, url: true },
        },
      },
      orderBy: { created_at: "desc" },
      take: 4,
    }),
  ]);

  const groupedCategoryArticles: Record<string, HomeArticle[]> = Object.create(null);
  for (const slug of Object.keys(categoryLimits)) groupedCategoryArticles[slug] = [];
  for (const article of categoryRows) {
    if (isDemoHomepageArticle(article)) continue;
    const slug = article.category_slug;
    (groupedCategoryArticles[slug] ??= []).push(toCategoryHomeArticle(article));
  }
  const categoryGroups = Object.fromEntries(
    Object.entries(groupedCategoryArticles).map(([slug, stories]) => [
      slug, stories.slice(0, Object.hasOwn(categoryLimits, slug) ? categoryLimits[slug] : 4),
    ]),
  );

  const provinceGroups: Record<string, HomeArticle[]> = Object.fromEntries(
    Object.values(provinceSlugs).map((key) => [key, []]),
  );
  for (const article of provinceArticles) {
    if (isDemoHomepageArticle(article)) continue;
    const key = provinceSlugs[article.category.slug];
    if (key) provinceGroups[key].push(toHomeArticle(article));
  }

  return {
    breakingNews: breakingNews.filter((item) => !item.title.includes("नमुना समाचार")),
    featured: featured.filter(article => article.homepage_position && !isDemoHomepageArticle(article)).slice(0, 2).map(toHomeArticle),
    categoryGroups,
    trending: trending.filter((article) => !isDemoHomepageArticle(article)).map(toHomeArticle),
    mostRead: mostRead.filter((article) => !isDemoHomepageArticle(article)).map(toHomeArticle),
    mostCommented: mostCommented.filter((article) => !isDemoHomepageArticle(article)).map(toHomeArticle),
    reels,
    matches,
    olderArticles: olderArticles.filter((article) => !isDemoHomepageArticle(article)).map(toHomeArticle),
    editorPicks: featured.filter(article => !article.homepage_position && !isDemoHomepageArticle(article)).slice(0, 4).map(toHomeArticle),
    provinceGroups,
    latestUpdates: latestUpdates.filter((article) => !isDemoHomepageArticle(article)).map(toHomeArticle),
    opinion: groupedCategoryArticles.bichar,
    mediaHighlights: {
      reels: reels.slice(0, 6),
      galleries: galleries.map(({ images, ...gallery }) => ({
        ...gallery,
        cover_image: publicGalleryCover(gallery.cover_image, images[0]?.url),
        images: images.map(({ id }) => ({ id })),
      })),
    },
  };
}

const getCachedPublicHomePayload = unstable_cache(
  loadPublicHomePayload,
  ["public-home-payload-v10"],
  { revalidate: 30, tags: ["public-home"] },
);

export function getPublicHomePayload(mode: "page" | "api" = "api"): Promise<HomePayload> {
  return getCachedPublicHomePayload(mode);
}

async function loadActiveHomepageSections(): Promise<HomepageSection[]> {
  const sections = await prisma.homepageSection.findMany({
    where: { is_active: true },
    orderBy: { sort_order: "asc" },
  });
  return sections.map((section) => ({
    ...section,
    layout: section.layout as HomepageSection["layout"],
  }));
}

const getCachedActiveHomepageSections = unstable_cache(
  loadActiveHomepageSections,
  ["active-homepage-sections-v1"],
  { revalidate: 30, tags: ["homepage-sections"] },
);

export function getActiveHomepageSections(): Promise<HomepageSection[]> {
  return getCachedActiveHomepageSections();
}
