import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const resend = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ auth: { resend } })),
}));

import { POST } from "@/app/api/v1/auth/send-verification/route";

function request(email: string, ip: string) {
  return new NextRequest("http://localhost/api/v1/auth/send-verification", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify({ email }),
  });
}

describe("send verification route", () => {
  afterEach(() => vi.clearAllMocks());

  it("reports successful delivery without exposing account existence", async () => {
    resend.mockResolvedValueOnce({ error: null });
    const response = await POST(request("reader@example.test", "192.0.2.101"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(resend).toHaveBeenCalledWith(expect.objectContaining({
      type: "signup",
      email: "reader@example.test",
    }));
  });

  it("reports provider failures generically instead of returning false success", async () => {
    resend.mockResolvedValueOnce({ error: { status: 500, message: "private provider detail" } });
    const response = await POST(request("reader@example.test", "192.0.2.102"));
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.success).toBe(false);
    expect(body.error).not.toContain("private provider detail");
  });

  it("keeps provider rate limits separate from account existence", async () => {
    resend.mockResolvedValueOnce({ error: { status: 429, message: "rate limited" } });
    const response = await POST(request("reader@example.test", "192.0.2.103"));

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
  });

  it("rejects invalid addresses before calling Supabase", async () => {
    const response = await POST(request("not-an-email", "192.0.2.104"));

    expect(response.status).toBe(400);
    expect(resend).not.toHaveBeenCalled();
  });
});
