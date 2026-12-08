import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notFoundResponse } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  try {
    const blog = await prisma.liveBlog.findFirst({
      where: { slug, status: { in: ["LIVE", "ENDED"] } },
      include: {
        posts: {
          orderBy: [{ published_at: "desc" }, { created_at: "desc" }],
          include: { author: { select: { id: true, name: true, image: true } } },
        },
      },
    });
    if (!blog) return notFoundResponse("लाइभ ब्लग फेला परेन");
    return NextResponse.json<ApiResponse>({ success: true, data: blog });
  } catch (error) {
    console.error("Live blog request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लाइभ ब्लग प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
