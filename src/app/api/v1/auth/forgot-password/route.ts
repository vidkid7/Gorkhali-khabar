import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, normalizeEmail } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ success: false, error: "Invalid content type" }, { status: 415 });
  }

  const rateLimit = checkRateLimit(`forgot-password:${getClientIp(request)}`, 5, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: "धेरै अनुरोधहरू। कृपया पछि प्रयास गर्नुहोस्" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? normalizeEmail(body.email) : "";
    if (!email || email.length > 254) {
      return NextResponse.json({ success: false, error: "इमेल आवश्यक छ" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient({ appendPkceFlowIdToRedirects: true });
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase Auth is not configured on this server." },
        { status: 503 },
      );
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const callback = new URL("/auth/callback", siteUrl);
    callback.searchParams.set("next", "/auth/reset-password");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: callback.toString(),
    });

    if (error && error.status === 429) {
      return NextResponse.json(
        { success: false, error: "धेरै अनुरोधहरू। कृपया पछि प्रयास गर्नुहोस्" },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }

    // Supabase intentionally avoids disclosing whether the email is registered.
    return NextResponse.json({
      success: true,
      message: "यदि इमेल दर्ता छ भने, रिसेट लिंक पठाइनेछ",
    });
  } catch (error) {
    console.error("Supabase password reset request error:", error);
    return NextResponse.json({ success: false, error: "त्रुटि भयो" }, { status: 500 });
  }
}
