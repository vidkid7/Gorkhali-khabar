import { NextResponse } from "next/server";
import { isPublicContentPath, normalizeContentPath } from "@/lib/content-placement";
import { findPublicContentBlocks } from "@/lib/public-content-pages";

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "/";
  if (!isPublicContentPath(path)) return NextResponse.json({ data: [] }, { status: 400 });
  try {
    return NextResponse.json({ data: await findPublicContentBlocks(normalizeContentPath(path)) }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Public content block lookup failed:", error);
    return NextResponse.json({ data: [] }, { status: 503 });
  }
}
