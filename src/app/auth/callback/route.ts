import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return value;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const flowId = params.get("sb_flow_id");
  const destination = safeNextPath(params.get("next"));
  const expectsRecovery = destination === "/auth/reset-password";
  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, request.url), {
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
  const failed = () => redirect(expectsRecovery
    ? "/auth/reset-password?error=invalid_link"
    : "/auth/login?error=auth_callback");

  if (!code) return failed();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return failed();

  const { data, error } = await supabase.auth.exchangeCodeForSession(
    code,
    flowId ? { flowId } : undefined,
  );
  if (error) return failed();
  if (expectsRecovery || ("redirectType" in data && data.redirectType === "recovery")) {
    return redirect("/auth/reset-password");
  }

  return redirect(destination);
}
