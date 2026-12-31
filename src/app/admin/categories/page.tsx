import { buildPublicArticleWhere } from "@/lib/public-articles";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/auth-helpers";
import { AdminCategoryManager } from "@/components/admin/AdminCategoryManager";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requirePageRole(["ADMIN", "EDITOR"]);
  const [categories, counts] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ sort_order: "asc" }, { name: "asc" }],
      include: { _count: { select: { articles: true } } },
    }),
    prisma.article.groupBy({ by: ["category_id"], where: buildPublicArticleWhere({}), _count: true }),
  ]);
  const published = new Map(counts.map(row => [row.category_id, row._count]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-nepali-serif)" }}>Categories</h1>
      </div>

      <AdminCategoryManager categories={categories.map(cat => ({ ...cat, published: published.get(cat.id) ?? 0 }))} />
    </div>
  );
}
