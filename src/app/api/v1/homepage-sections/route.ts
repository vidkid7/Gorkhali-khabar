import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sections = await prisma.homepageSection.findMany({
      where: { is_active: true },
      orderBy: { sort_order: "asc" },
    });
    return NextResponse.json<ApiResponse>({ success: true, data: sections });
  } catch (error) {
    console.error("Homepage sections request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "मुख्य पृष्ठका खण्डहरू प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
