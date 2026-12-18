// @vitest-environment node
import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/v1/auth/forgot-password/route";
import { POST as confirmRecovery } from "@/app/api/v1/auth/confirm-recovery/route";
import { GET } from "@/app/auth/callback/route";
import { readSupabaseRecoveryLink } from "@/lib/supabase/recovery-link";

const { cookies } = vi.hoisted(() => ({ cookies: new Map<string, string>() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => value ? cookies.set(name, value) : cookies.delete(name),
  }),
}));

const origin = "https://news.example.test";
const authOrigin = "https://supabase.example.test";

beforeEach(() => {
  cookies.clear();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", authOrigin);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "supabase-test-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("password recovery callback", () => {
  it("exchanges the code with its own verifier after a second request from the same browser", async () => {
    const recoveries: Array<{ redirect: URL; challenge: string }> = [];
    const fetchMock = vi.fn(async (input: URL | RequestInfo, init?: RequestInit) => {
      const url = new URL(String(input));
      const body = JSON.parse(String(init?.body));
      expect(url.origin).toBe(authOrigin);
      if (url.pathname === "/auth/v1/recover") {
        recoveries.push({
          redirect: new URL(url.searchParams.get("redirect_to")!),
          challenge: body.code_challenge,
        });
        return Response.json({});
      }
      expect(url.pathname).toBe("/auth/v1/token");
      expect(url.searchParams.get("grant_type")).toBe("pkce");
      expect(body.auth_code).toBe("disposable-auth-code");
      expect(createHash("sha256").update(body.code_verifier).digest("base64url"))
        .toBe(recoveries[0].challenge);
      return Response.json({
        access_token: "test-access-token",
        refresh_token: "test-refresh-token",
        expires_in: 3600,
        user: { id: "disposable-user" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    for (const email of ["first@example.test", "second@example.test"]) {
      const request = new NextRequest(`${origin}/api/v1/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      expect((await POST(request)).status).toBe(200);
    }
    const [first, second] = recoveries;
    expect(first.redirect.searchParams.get("sb_flow_id")).toBeTruthy();
    expect(first.redirect.searchParams.get("sb_flow_id")).not.toBe(second.redirect.searchParams.get("sb_flow_id"));
    first.redirect.searchParams.set("code", "disposable-auth-code");

    const response = await GET(new NextRequest(first.redirect));
    expect(response.headers.get("location")).toBe(`${origin}/auth/reset-password`);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(cookies.has("sb-supabase-auth-token")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("offers a fresh recovery request when the browser has no verifier", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const url = `${origin}/auth/callback?next=%2Fauth%2Freset-password&code=disposable-auth-code`;
    const response = await GET(new NextRequest(url));
    expect(response.headers.get("location")).toBe(`${origin}/auth/reset-password?error=invalid_link`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the generic login error for other failed callbacks", async () => {
    const response = await GET(new NextRequest(`${origin}/auth/callback?next=%2Fprofile`));
    expect(response.headers.get("location")).toBe(`${origin}/auth/login?error=auth_callback`);
  });
});

describe("email link recovery without a browser verifier", () => {
  const tokenHash = `pkce_${"a".repeat(56)}`;

  it("reads only recovery links issued by this Supabase project", () => {
    const url = `${authOrigin}/auth/v1/verify?token=${tokenHash}&type=recovery`;
    expect(readSupabaseRecoveryLink(url, authOrigin)).toBe(tokenHash);
    expect(readSupabaseRecoveryLink(url.replace("recovery", "signup"), authOrigin)).toBeNull();
    expect(readSupabaseRecoveryLink(url.replace(authOrigin, "https://other.example.test"), authOrigin)).toBeNull();
  });

  it("stores a session when Supabase verifies the recovery hash in a fresh browser", async () => {
    const fetchMock = vi.fn(async (input: URL | RequestInfo, init?: RequestInit) => {
      expect(String(input)).toBe(`${authOrigin}/auth/v1/verify`);
      expect(JSON.parse(String(init?.body))).toMatchObject({ type: "recovery", token_hash: tokenHash });
      return Response.json({
        access_token: "test-access-token",
        refresh_token: "test-refresh-token",
        expires_in: 3600,
        user: { id: "disposable-user" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await confirmRecovery(new NextRequest(`${origin}/api/v1/auth/confirm-recovery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tokenHash }),
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(cookies.has("sb-supabase-auth-token")).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed hashes before contacting Supabase", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await confirmRecovery(new NextRequest(`${origin}/api/v1/auth/confirm-recovery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tokenHash: "not-a-token" }),
    }));
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
