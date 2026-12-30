import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findMany, requireRole } = vi.hoisted(() => ({
  findMany: vi.fn(),
  requireRole: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { advertisement: { findMany } },
}));

vi.mock("@/lib/auth-helpers", () => ({
  requireRole,
  unauthorizedResponse: () => new Response(JSON.stringify({ success: false }), { status: 401 }),
  forbiddenResponse: () => new Response(JSON.stringify({ success: false }), { status: 403 }),
}));

vi.mock("@/lib/audit", () => ({ auditLog: vi.fn() }));

import { GET } from "@/app/api/v1/ads/route";

describe("advertisements route", () => {
  beforeEach(() => {
    findMany.mockResolvedValue([]);
    requireRole.mockResolvedValue({ error: null, session: { user: { id: "admin-1" } } });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("keeps public ad listings limited to active ads within their schedule", async () => {
    const response = await GET(new NextRequest("http://localhost/api/v1/ads"));

    expect(response.status).toBe(200);
    expect(requireRole).not.toHaveBeenCalled();
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        is_active: true,
        AND: expect.any(Array),
        NOT: {
          id: { in: ["ad-header", "ad-sidebar", "ad-in-article", "ad-footer", "ad-between-sections"] },
          target_url: "https://example.com",
        },
      }),
    }));
  });

  it("lets administrators list scheduled and inactive ads", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/v1/ads?includeAll=true"),
    );

    expect(response.status).toBe(200);
    expect(requireRole).toHaveBeenCalledWith(["ADMIN", "EDITOR"]);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
  });

  it("restricts editor management to the sidebar", async () => {
    requireRole.mockResolvedValueOnce({ error: null, session: { user: { role: "EDITOR" } } });
    await GET(new NextRequest("http://localhost/api/v1/ads?includeAll=true&position=HEADER"));
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { position: { type: "SIDEBAR" } } }));
  });

  it("does not expose all ads to an unauthenticated caller", async () => {
    requireRole.mockResolvedValueOnce({ error: "unauthorized", session: null });

    const response = await GET(
      new NextRequest("http://localhost/api/v1/ads?includeAll=true"),
    );

    expect(response.status).toBe(401);
    expect(findMany).not.toHaveBeenCalled();
  });

  it("does not expose all ads to a non-admin caller", async () => {
    requireRole.mockResolvedValueOnce({ error: "forbidden", session: null });

    const response = await GET(
      new NextRequest("http://localhost/api/v1/ads?includeAll=true"),
    );

    expect(response.status).toBe(403);
    expect(findMany).not.toHaveBeenCalled();
  });

  it("keeps position filtering for the admin list", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/v1/ads?includeAll=true&position=SIDEBAR"),
    );

    expect(response.status).toBe(200);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { position: { type: "SIDEBAR" } },
    }));
  });
});
