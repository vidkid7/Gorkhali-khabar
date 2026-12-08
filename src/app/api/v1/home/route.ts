import { NextResponse } from "next/server";
import type { ApiResponse } from "@/types";
import { getPublicHomePayload } from "@/lib/home-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json<ApiResponse>({
      success: true,
      data: await getPublicHomePayload(),
    });
  } catch (error) {
    console.error("Homepage data request failed:", error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: "मुख्य पृष्ठको सामग्री प्राप्त गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
