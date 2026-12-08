import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp, normalizeEmail } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function authEmailRedirect(request: NextRequest) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const callback = new URL("/auth/callback", siteUrl);
  callback.searchParams.set("next", "/auth/login?verified=true");
  return callback.toString();
}

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ success: false, error: "Invalid content type" }, { status: 415 });
  }

  const rateLimit = checkRateLimit(`register:${getClientIp(request)}`, 5, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: "धेरै अनुरोधहरू। कृपया पछि प्रयास गर्नुहोस्" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0].message },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Supabase Auth is not configured on this server." },
        { status: 503 },
      );
    }

    const { error } = await supabase.auth.signUp({
      email: normalizeEmail(parsed.data.email),
      password: parsed.data.password,
      options: {
        data: { name: parsed.data.name },
        emailRedirectTo: authEmailRedirect(request),
      },
    });

    // Do not reveal whether an email already has a Supabase account.
    if (error && error.status !== 422) {
      return NextResponse.json(
        { success: false, error: "दर्ता गर्न सकिएन। कृपया पछि प्रयास गर्नुहोस्" },
        { status: error.status === 429 ? 429 : 400 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "यदि यो इमेल दर्ता गर्न मिल्छ भने, पुष्टि इमेल पठाइनेछ।",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Supabase registration error:", error);
    return NextResponse.json(
      { success: false, error: "दर्ता गर्दा त्रुटि भयो" },
      { status: 500 },
    );
  }
}
