import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp, normalizeEmail } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ success: false, error: "Invalid content type" }, { status: 415 });
  }

  const rateLimit = checkRateLimit(`send-verification:${getClientIp(request)}`, 3, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: "धेरै अनुरोधहरू। कृपया पछि प्रयास गर्नुहोस्" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? normalizeEmail(body.email) : "";
  if (!email || email.length > 254 || !z.string().email().safeParse(email).success) {
    return NextResponse.json({ success: false, error: "इमेल आवश्यक छ" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Supabase Auth is not configured on this server." },
      { status: 503 },
    );
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const callback = new URL("/auth/callback", siteUrl);
  callback.searchParams.set("next", "/auth/login?verified=true");
  try {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: callback.toString() },
    });
    if (error) {
      if (error.status === 429) {
        return NextResponse.json(
          { success: false, error: "धेरै अनुरोधहरू। कृपया पछि प्रयास गर्नुहोस्" },
          { status: 429, headers: { "Retry-After": "60" } },
        );
      }
      console.error("Supabase verification email send failed:", error.message);
      return NextResponse.json(
        { success: false, error: "पुष्टि इमेल पठाउन सकिएन। कृपया पछि प्रयास गर्नुहोस्" },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Supabase verification email request failed:", error);
    return NextResponse.json(
      { success: false, error: "पुष्टि इमेल पठाउन सकिएन। कृपया पछि प्रयास गर्नुहोस्" },
      { status: 502 },
    );
  }

  return NextResponse.json({
    success: true,
    message: "यदि इमेल प्रमाणित गर्न मिल्छ भने, नयाँ पुष्टि लिंक पठाइनेछ।",
  });
}
