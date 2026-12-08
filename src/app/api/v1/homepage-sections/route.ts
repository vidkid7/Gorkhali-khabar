import { NextResponse } from "next/server";
import type { ApiResponse } from "@/types";
import { getActiveHomepageSections } from "@/lib/home-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sections = await getActiveHomepageSections();
    return NextResponse.json<ApiResponse>({ success: true, data: sections });
  } catch (error) {
    console.error("Homepage sections request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "मुख्य पृष्ठका खण्डहरू प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
