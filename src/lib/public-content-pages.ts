import "server-only";

import { prisma } from "@/lib/prisma";
import { sanitizeArticleHtml } from "@/lib/html";

const pageSelect = { slug: true, title: true, title_en: true, body: true, body_en: true, placement: true } as const;

function safeBody<T extends { body: string; body_en: string | null }>(record: T): T {
  return {
    ...record,
    body: sanitizeArticleHtml(record.body),
    body_en: record.body_en ? sanitizeArticleHtml(record.body_en) : null,
  };
}

export async function findManagedPage(path: string) {
  try {
    const page = await prisma.contentPage.findFirst({
      where: { target_path: path, placement: "replace", is_published: true },
      select: pageSelect,
      orderBy: [{ sort_order: "asc" }, { slug: "asc" }],
    });
    return page ? safeBody(page) : null;
  } catch (error) {
    console.error("Managed page lookup failed:", error);
    return null;
  }
}

export async function findPublishedContentPage(slug: string) {
  const page = await prisma.contentPage.findFirst({
    where: { slug, target_path: null, is_published: true },
    select: pageSelect,
  });
  return page ? safeBody(page) : null;
}

export async function findPublicContentBlocks(path: string) {
  const records = await prisma.contentPage.findMany({
    where: { is_published: true, OR: [{ target_path: path, placement: { in: ["before", "after"] } }, { target_path: "/", placement: "footer" }] },
    select: pageSelect,
    orderBy: [{ sort_order: "asc" }, { slug: "asc" }],
  });
  return records.map(safeBody);
}
