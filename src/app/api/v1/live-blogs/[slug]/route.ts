import { NextResponse } from "next/server";
import { findPublicLiveBlog } from "@/lib/public-detail-data";
import { notFoundResponse } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  try {
    const blog = await findPublicLiveBlog(slug);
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
