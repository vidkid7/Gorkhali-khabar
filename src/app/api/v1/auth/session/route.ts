import { NextResponse } from "next/server";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";

export async function GET() {
  const { error, session } = await requireAuth();
  if (error) return unauthorizedResponse();
  return NextResponse.json({ success: true, data: session }, {
    headers: { "Cache-Control": "no-store" },
  });
}
