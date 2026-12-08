import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { count, findMany } = vi.hoisted(() => ({
  count: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { match: { count, findMany } },
}));
vi.mock("@/lib/auth-helpers", () => ({
  forbiddenResponse: vi.fn(),
  requireRole: vi.fn(),
  unauthorizedResponse: vi.fn(),
}));
vi.mock("@/lib/audit", () => ({ auditLog: vi.fn() }));

import { GET } from "@/app/api/v1/sports/matches/route";

describe("sports matches route", () => {
  beforeEach(() => {
    findMany.mockResolvedValue([]);
    count.mockResolvedValue(0);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("lists matches when no status filter is supplied", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/v1/sports/matches"),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      data: { data: [], total: 0, page: 1 },
    });
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
    expect(count).toHaveBeenCalledWith({ where: {} });
  });

  it("filters by a supported match status", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/v1/sports/matches?status=LIVE"),
    );

    expect(response.status).toBe(200);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "LIVE" } }),
    );
    expect(count).toHaveBeenCalledWith({ where: { status: "LIVE" } });
  });

  it("ignores an unsupported match status", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/v1/sports/matches?status=INVALID"),
    );

    expect(response.status).toBe(200);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
  });
});
