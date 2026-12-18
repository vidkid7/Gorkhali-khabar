import { NextResponse } from "next/server";

function safeCallbackUrl(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }

  return value;
}

export function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const destination = new URL("/auth/login", requestUrl);
  const callbackUrl =
    safeCallbackUrl(requestUrl.searchParams.get("callbackUrl")) ??
    safeCallbackUrl(requestUrl.searchParams.get("next"));

  if (callbackUrl) destination.searchParams.set("callbackUrl", callbackUrl);

  return NextResponse.redirect(destination, {
    headers: { "Cache-Control": "no-store" },
  });
}
