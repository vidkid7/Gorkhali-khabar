import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  // Legacy app-owned verification tokens cannot validate a Supabase identity.
  return NextResponse.redirect(
    new URL("/auth/login?error=legacy_verification_link", request.url),
  );
}
