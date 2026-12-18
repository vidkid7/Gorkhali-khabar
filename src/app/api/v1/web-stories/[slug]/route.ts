import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildPublicWebStoryWhere } from "@/lib/public-web-stories";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const story = await prisma.webStory.findFirst({
      where: { ...buildPublicWebStoryWhere(), slug },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });
    if (!story) return NextResponse.json<ApiResponse>({ success: false, error: "वेब स्टोरी फेला परेन" }, { status: 404 });
    return NextResponse.json<ApiResponse>({ success: true, data: story });
  } catch (error) {
    console.error("Web Story detail failed:", error);
    return NextResponse.json<ApiResponse>({ success: false, error: "वेब स्टोरी प्राप्त गर्दा त्रुटि भयो" }, { status: 500 });
  }
}
