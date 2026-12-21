import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicLiveBlogWhere } from "@/lib/public-media";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const blogs = await prisma.liveBlog.findMany({
      where: publicLiveBlogWhere,
      include: {
        posts: {
          orderBy: [{ published_at: "desc" }, { created_at: "desc" }],
          include: { author: { select: { id: true, name: true, image: true } } },
        },
      },
      orderBy: { started_at: "desc" },
    });
    return NextResponse.json<ApiResponse>({ success: true, data: blogs });
  } catch (error) {
    console.error("Live blogs request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लाइभ ब्लगहरू प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
