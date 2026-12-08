import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, unauthorizedResponse } from "@/lib/auth-helpers";
import { passwordUpdateSchema } from "@/lib/validations";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ success: false, error: "Invalid content type" }, { status: 415 });
  }

  const rateLimit = checkRateLimit(`reset-password:${getClientIp(request)}`, 10, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { success: false, error: "धेरै अनुरोधहरू। कृपया पछि प्रयास गर्नुहोस्" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = passwordUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0].message },
      { status: 400 },
    );
  }

  const { error: authError, session } = await requireAuth();
  if (authError || !session) return unauthorizedResponse();

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Supabase Auth is not configured on this server." },
      { status: 503 },
    );
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return NextResponse.json(
      { success: false, error: "पासवर्ड परिवर्तन गर्न सकिएन। लिंक फेरि खोल्नुहोस्" },
      { status: 400 },
    );
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      password_hash: null,
      failed_login_count: 0,
      locked_until: null,
      last_failed_login_at: null,
      session_version: { increment: 1 },
    },
  });
  await prisma.session.deleteMany({ where: { userId: session.user.id } });
  await supabase.auth.signOut({ scope: "global" });

  return NextResponse.json({
    success: true,
    message: "पासवर्ड सफलतापूर्वक रिसेट भयो। कृपया फेरि लगइन गर्नुहोस्।",
  });
}
