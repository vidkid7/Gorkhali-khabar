import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decodePublicSlugParam } from "@/lib/public-articles";
import { notFoundResponse } from "@/lib/auth-helpers";
import type { ApiResponse } from "@/types";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const data = await prisma.gallery.findUnique({
      where: { slug: decodePublicSlugParam(slug), is_active: true },
      include: {
        images: { orderBy: { sort_order: "asc" } },
        _count: { select: { images: true } },
      },
    });
    if (!data) return notFoundResponse("ग्यालेरी फेला परेन");
    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch (cause) {
    console.error("Gallery slug request failed:", cause);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "ग्यालेरी प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
