import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/lib/auth-helpers";
import { EditArticleForm } from "./EditArticleForm";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditArticlePage({ params }: PageProps) {
  const session = await requirePageRole(["ADMIN", "EDITOR", "AUTHOR"]);
  const { id } = await params;

  const [article, categories, tags] = await Promise.all([
    prisma.article.findFirst({
      where: {
        id,
        ...(session.user.role === "AUTHOR" ? { author_id: session.user.id } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
        author: { select: { id: true, name: true } },
        tags: { include: { tag: { select: { id: true, name: true } } } },
      },
    }),
    prisma.category.findMany({ where: { is_active: true }, orderBy: { sort_order: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!article) notFound();

  return (
    <EditArticleForm
      article={article}
      categories={categories}
      tags={tags}
      canDelete={session.user.role === "ADMIN"}
    />
  );
}
