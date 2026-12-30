import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildPublicArticleByIdWhere } from "@/lib/public-articles";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (request.headers.get("content-type") !== "application/json") return new Response(null, { status: 415 });
  const { id } = await params;
  try {
    const [article] = await prisma.article.updateManyAndReturn({
      where: { ...buildPublicArticleByIdWhere(id), published_at: { lte: new Date() } },
      data: { share_clicks: { increment: 1 } },
      select: { share_clicks: true },
    });
    return article ? NextResponse.json(article) : new Response(null, { status: 404 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
