import { RefreshNews } from "@/components/ui/RefreshNews";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { buildPublicArticleWhere } from "@/lib/public-articles";
import { adToBS, daysInBSMonth, firstDayOfBSMonth } from "@/lib/nepali-date";
import { SidebarListClient } from "@/components/ui/SidebarListClient";

const select = { id: true, short_id: true, slug: true, title: true, title_en: true, featured_image: true };

const rankings = unstable_cache(async () => {
  const where = { ...buildPublicArticleWhere({}), published_at: { lte: new Date() } };
  const [read, counts, latest] = await Promise.all([
    prisma.article.findMany({
      where: { ...where, view_count: { gt: 0 } },
      orderBy: [{ view_count: "desc" }, { published_at: "desc" }, { id: "asc" }],
      select,
      take: 6,
    }),
    prisma.comment.groupBy({
      by: ["article_id"],
      where: { status: "APPROVED", article: where },
      _count: { id: true },
      orderBy: [{ _count: { id: "desc" } }, { article_id: "asc" }],
      take: 11,
    }),
    prisma.article.findMany({
      where,
      orderBy: [{ published_at: "desc" }, { short_id: "desc" }],
      select, take: 6,
    }),
  ]);
  const stories = counts.length ? await prisma.article.findMany({
    where: { ...where, id: { in: counts.map(c => c.article_id) } },
    select,
  }) : [];
  const commented = counts.flatMap(c => {
    const story = stories.find(s => s.id === c.article_id);
    return story ? [{ ...story, comments: c._count.id }] : [];
  });
  return { read, commented, latest };
}, ["article-sidebar-v2"], { revalidate: 30, tags: ["public-articles"] });

export async function ArticleSidebar({ currentId }: { currentId?: string }) {
  const data = await rankings().catch(() => null);
  if (!data) return null;
  const read = data.read.filter(s => s.id !== currentId).slice(0, 5);
  const commented = data.commented.filter(s => s.id !== currentId && !read.some(r => r.id === s.id)).slice(0, 5);
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kathmandu" }).format(new Date());
  const { year, month, day } = adToBS(new Date(date + "T12:00:00"));
  return <><RefreshNews /><SidebarListClient latest={data.latest} currentId={currentId} read={read} commented={commented} calendar={{
    year, month, day, first: firstDayOfBSMonth(year, month), days: daysInBSMonth(year, month),
  }} /></>;
}
