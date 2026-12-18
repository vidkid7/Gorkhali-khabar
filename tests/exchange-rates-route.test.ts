import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirst, findMany } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  default: { forexRate: { findFirst, findMany } },
  prisma: { forexRate: { findFirst, findMany } },
}));

import { GET } from "@/app/api/v1/finance/exchange-rates/route";

describe("public exchange rates route", () => {
  beforeEach(() => {
    findFirst.mockReset();
    findMany.mockReset();
  });

  it("returns current rates without a shared cache that can outlive admin edits", async () => {
    const latestDate = new Date("2026-12-16T00:00:00.000Z");
    findFirst.mockResolvedValue({ date: latestDate });
    findMany.mockResolvedValue([
      {
        currency: "ZQA",
        currency_name: "Local Audit Disposable",
        buy: 1.23,
        sell: 1.24,
        unit: 1,
      },
    ]);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: [{ code: "ZQA", name: "Local Audit Disposable" }],
    });
  });
});
