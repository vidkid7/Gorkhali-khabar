import { NextResponse } from "next/server";
import { notFoundResponse } from "@/lib/auth-helpers";
import { findPublicArticle } from "@/lib/public-detail-data";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  try {
    const article = await findPublicArticle(slug);
    if (!article) return notFoundResponse("लेख फेला परेन");
    return NextResponse.json<ApiResponse>({ success: true, data: article });
  } catch (error) {
    console.error("Article slug request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "लेख प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
