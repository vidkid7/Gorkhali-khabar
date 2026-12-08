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
    const page = await prisma.contentPage.findFirst({
      where: { slug, is_published: true },
    });
    if (!page) return notFoundResponse("पृष्ठ फेला परेन");
    return NextResponse.json<ApiResponse>({ success: true, data: page });
  } catch (error) {
    console.error("Content page request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "पृष्ठ प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
