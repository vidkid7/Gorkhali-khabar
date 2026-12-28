import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

const ADMIN_SECRET = process.env.ADMIN_SECRET_PATH || "admin";
const adminPageBase = `/${ADMIN_SECRET}`;
const adminPaths = [adminPageBase, "/api/v1/admin"];

function isUnderPath(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60_000;
const RATE_LIMIT_MAX = 100;
const RATE_LIMIT_READ_MAX = 300;
const RATE_LIMIT_AUTH_MAX = 5;
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function normalizeHost(value: string | null | undefined) {
  return value?.trim().toLowerCase().replace(/\.$/, "") || "";
}

function addUrlHost(hosts: Set<string>, value: string | null | undefined) {
  if (!value) return;
  try {
    hosts.add(normalizeHost(new URL(value).host));
  } catch {
    // Ignore unset or malformed environment values.
  }
}

function allowedOriginHosts(request: NextRequest) {
  const hosts = new Set<string>();
  hosts.add(normalizeHost(request.nextUrl.host));
  hosts.add(normalizeHost(request.headers.get("host")));
  for (const host of (request.headers.get("x-forwarded-host") || "").split(",")) {
    hosts.add(normalizeHost(host));
  }
  addUrlHost(hosts, process.env.NEXT_PUBLIC_SITE_URL);
  addUrlHost(hosts, process.env.AUTH_URL);
  hosts.delete("");
  return hosts;
}

function isRateLimited(key: string, maxRequests: number): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return false;
  }
  entry.count++;
  return entry.count > maxRequests;
}

if (typeof globalThis !== "undefined") {
  const cleanupKey = "__rateLimitCleanup";
  if (!(globalThis as Record<string, unknown>)[cleanupKey]) {
    (globalThis as Record<string, unknown>)[cleanupKey] = true;
    setInterval(() => {
      const now = Date.now();
      for (const [key, val] of rateLimitMap) {
        if (now > val.resetTime) rateLimitMap.delete(key);
      }
    }, 300_000);
  }
}

function copyCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (process.env.API_ONLY === "true" && !pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { response, claims } = await updateSupabaseSession(request);
  const requiresLogin =
    isUnderPath(pathname, adminPageBase) || isUnderPath(pathname, "/profile");

  if (requiresLogin && !claims?.sub) {
    const login = new URL("/auth/login", request.url);
    login.searchParams.set("callbackUrl", pathname + request.nextUrl.search);
    return copyCookies(
      response,
      NextResponse.redirect(login, { headers: { "Cache-Control": "no-store" } }),
    );
  }

  return handleRequest(request, response);
}

function handleRequest(
  request: NextRequest,
  response: NextResponse = NextResponse.next({ request }),
) {
  const { pathname } = request.nextUrl;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const isAdminPath = adminPaths.some((base) => isUnderPath(pathname, base));

  if (isUnderPath(pathname, "/admin") && ADMIN_SECRET !== "admin") {
    return copyCookies(response, NextResponse.redirect(new URL("/", request.url)));
  }

  if (pathname.startsWith("/api/") && UNSAFE_METHODS.has(request.method)) {
    const origin = request.headers.get("origin");
    if (origin) {
      let originHost = "";
      try {
        originHost = new URL(origin).host;
      } catch {
        return copyCookies(
          response,
          NextResponse.json({ error: "Invalid request origin" }, { status: 403 }),
        );
      }
      if (!allowedOriginHosts(request).has(normalizeHost(originHost))) {
        return copyCookies(
          response,
          NextResponse.json({ error: "Invalid request origin" }, { status: 403 }),
        );
      }
    }
  }

  if (pathname.startsWith("/api/")) {
    const isAuthMutation = pathname.startsWith("/api/v1/auth/") && request.method !== "GET";
    const limit = isAuthMutation
      ? RATE_LIMIT_AUTH_MAX
      : request.method === "GET"
        ? RATE_LIMIT_READ_MAX
        : RATE_LIMIT_MAX;
    const rateLimitKey = `${ip}:${request.method}:${pathname}`;
    if (isRateLimited(rateLimitKey, limit)) {
      return copyCookies(
        response,
        NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 }),
      );
    }
  }

  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );

  const scriptSrc = ["'self'", "'unsafe-inline'", "https://accounts.google.com"];
  if (process.env.NODE_ENV !== "production") scriptSrc.push("'unsafe-eval'");

  const connectSources = [
    "'self'",
    "https://accounts.google.com",
    "https://wttr.in",
    "https://air-quality-api.open-meteo.com",
    "https://api.cloudinary.com",
    "https://*.railway.app",
  ];
  const supabaseUrl = getSupabasePublicConfig()?.url;
  if (supabaseUrl) connectSources.push(supabaseUrl);

  // Public pages can navigate to articles without receiving a new document policy.
  const publicPage = !isAdminPath && !["/api", "/admin", "/auth", "/profile"].some((base) => isUnderPath(pathname, base));
  response.headers.set("Cross-Origin-Embedder-Policy", publicPage ? "credentialless" : "require-corp");
  const mgid = publicPage ? " https://*.mgid.com" : "";
  if (publicPage) {
    scriptSrc.push("https://jsc.mgid.com", "https://servicer.mgid.com");
    connectSources.push("https://*.mgid.com");
  }

  const cspDirectives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com${mgid}`,
    "img-src 'self' data: blob: https:",
    `font-src 'self' https://fonts.gstatic.com${mgid}`,
    `connect-src ${connectSources.join(" ")}`,
    `frame-src https://accounts.google.com https://www.youtube.com https://www.youtube-nocookie.com${mgid}`,
    "frame-ancestors 'none'",
    "media-src 'self' blob: data: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (publicPage) cspDirectives.push("worker-src 'self' blob:");
  if (process.env.NODE_ENV === "production") cspDirectives.push("upgrade-insecure-requests");
  response.headers.set("Content-Security-Policy", cspDirectives.join("; "));

  if (isAdminPath || pathname.startsWith("/api/v1/auth/")) {
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    response.headers.set("Pragma", "no-cache");
  }

  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload",
    );
  }

  if (isAdminPath) {
    const adminIpWhitelist = (process.env.ADMIN_IP_WHITELIST || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (adminIpWhitelist.length > 0 && !adminIpWhitelist.includes(ip)) {
      const denied = pathname.startsWith("/api/")
        ? NextResponse.json({ error: "Forbidden" }, { status: 403 })
        : NextResponse.redirect(new URL("/", request.url));
      return copyCookies(response, denied);
    }
  }

  if (ADMIN_SECRET !== "admin" && isUnderPath(pathname, adminPageBase)) {
    const rewritten = pathname.replace(adminPageBase, "/admin") || "/admin";
    const newUrl = request.nextUrl.clone();
    newUrl.pathname = rewritten;
    return copyCookies(response, NextResponse.rewrite(newUrl, { headers: response.headers }));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|images|manifest.json).*)"],
};
