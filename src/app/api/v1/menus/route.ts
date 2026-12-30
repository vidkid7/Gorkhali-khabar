import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const location = request.nextUrl.searchParams.get("location") || "header";
  try {
    const menus = await prisma.editorialMenu.findMany({
      where: { location, is_active: true },
      orderBy: { sort_order: "asc" },
    });
    return NextResponse.json<ApiResponse>({ success: true, data: menus }, {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  } catch (error) {
    console.error("Navigation request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "मेनु प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
