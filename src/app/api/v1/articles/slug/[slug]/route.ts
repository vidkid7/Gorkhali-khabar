import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notFoundResponse } from "@/lib/auth-helpers";
import { buildPublicArticleWhere } from "@/lib/public-articles";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  try {
    const article = await prisma.article.findFirst({
      where: { slug: decodeURIComponent(slug), ...buildPublicArticleWhere({}) },
      include: {
        category: {
          select: { id: true, name: true, name_en: true, slug: true, color: true },
        },
        author: { select: { id: true, name: true, image: true } },
        tags: {
          include: {
            tag: { select: { id: true, name: true, name_en: true, slug: true } },
          },
        },
      },
    });
    if (!article) return notFoundResponse("लेख फेला परेन");

    const { tags, ...articleData } = article;
    return NextResponse.json<ApiResponse>({
      success: true,
      data: { ...articleData, tags: tags.map(({ tag }) => tag) },
    });
  } catch (error) {
    console.error("Article slug request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लेख प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
