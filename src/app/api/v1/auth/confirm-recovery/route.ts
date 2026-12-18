import { NextRequest, NextResponse } from "next/server";
import { isRecoveryHash } from "@/lib/supabase/recovery-link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ success: false }, { status: 415 });
  }

  const body = await request.json().catch(() => null);
  if (!isRecoveryHash(body?.tokenHash)) {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ success: false }, { status: 503 });

  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: body.tokenHash,
    type: "recovery",
  });

  if (error || !data.session) {
    const status = error?.status === 429 ? 429 : (error?.status ?? 0) >= 500 ? 503 : 400;
    return NextResponse.json({ success: false }, { status });
  }

  return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
}
