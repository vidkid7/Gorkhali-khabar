import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readPagination } from "@/lib/pagination";
import { buildPublicWebStoryWhere } from "@/lib/public-web-stories";
import type { ApiResponse, PaginatedResponse } from "@/types";
import type { WebStory } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { page, pageSize, skip } = readPagination(request.nextUrl.searchParams, 20);
    const where = buildPublicWebStoryWhere();
    const [stories, total] = await Promise.all([
      prisma.webStory.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { created_at: "desc" },
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
      prisma.webStory.count({ where }),
    ]);
    const data: PaginatedResponse<WebStory> & { data: typeof stories } = {
      data: stories,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
    return NextResponse.json<ApiResponse<typeof data>>({ success: true, data });
  } catch (error) {
    console.error("Web Stories list failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "वेब स्टोरीहरू प्राप्त गर्दा त्रुटि भयो" }, { status: 500 });
  }
}
