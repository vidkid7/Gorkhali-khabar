import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryState } = vi.hoisted(() => ({ queryState: { fail: false } }));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: async () => {
      if (queryState.fail) throw new Error("database unavailable");
      return [{ 1: 1 }];
    },
  },
}));

describe("service status endpoint", () => {
  beforeEach(() => {
    queryState.fail = false;
  });

  it("reports healthy when the database responds", async () => {
    const { GET } = await import("@/app/api/v1/status/route");

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: { service: "gorkhali-khabar", status: "ok" },
    });
  });

  it("returns unavailable when the database cannot be reached", async () => {
    queryState.fail = true;
    const { GET } = await import("@/app/api/v1/status/route");

    const response = await GET();

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: "Service unavailable",
    });
  });
});
