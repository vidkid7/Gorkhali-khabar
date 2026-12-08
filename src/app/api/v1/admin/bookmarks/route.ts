import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forbiddenResponse, requireRole, unauthorizedResponse } from "@/lib/auth-helpers";
import type { Prisma } from "@prisma/client";
import type { ApiResponse } from "@/types";

export async function GET(request: NextRequest) {
  const auth = await requireRole(["ADMIN", "EDITOR"]);
  if (auth.error) return auth.error === "unauthorized" ? unauthorizedResponse() : forbiddenResponse();
  const search = request.nextUrl.searchParams.get("search")?.trim();
  const where: Prisma.BookmarkWhereInput = search
    ? { article: { title: { contains: search, mode: "insensitive" } } }
    : {};
  try {
    const [bookmarks, total, popularArticles, activeUsers] = await Promise.all([
      prisma.bookmark.findMany({
        where,
        orderBy: { created_at: "desc" },
        take: 50,
        include: {
          user: { select: { id: true, name: true, email: true } },
          article: { select: { id: true, title: true, slug: true } },
        },
      }),
      prisma.bookmark.count({ where }),
      prisma.bookmark.groupBy({ by: ["article_id"], _count: { _all: true }, orderBy: { _count: { article_id: "desc" } }, take: 10 }),
      prisma.bookmark.groupBy({ by: ["user_id"], _count: { _all: true }, orderBy: { _count: { user_id: "desc" } }, take: 10 }),
    ]);
    const [articles, users] = await Promise.all([
      prisma.article.findMany({ where: { id: { in: popularArticles.map((row) => row.article_id) } }, select: { id: true, title: true, slug: true } }),
      prisma.user.findMany({ where: { id: { in: activeUsers.map((row) => row.user_id) } }, select: { id: true, name: true } }),
    ]);
    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        bookmarks,
        total,
        popularArticles: popularArticles.map((row) => ({ ...row, article: articles.find((article) => article.id === row.article_id) ?? null })),
        activeUsers: activeUsers.map((row) => ({ ...row, user: users.find((user) => user.id === row.user_id) ?? null })),
      },
    });
  } catch (error) {
    console.error("Admin bookmarks list failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "बुकमार्कहरू प्राप्त गर्दा त्रुटि भयो" }, { status: 500 });
  }
}
