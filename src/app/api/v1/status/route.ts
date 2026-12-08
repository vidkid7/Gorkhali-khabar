import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ApiResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json<ApiResponse>({
      success: true,
      data: { service: "gorkhali-khabar", status: "ok" },
    });
  } catch {
    return NextResponse.json<ApiResponse>(
      { success: false, error: "Service unavailable" },
      { status: 503 },
    );
  }
}
