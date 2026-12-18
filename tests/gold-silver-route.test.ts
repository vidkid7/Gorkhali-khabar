import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  default: { goldSilverPrice: { findFirst } },
  prisma: { goldSilverPrice: { findFirst } },
}));

import { GET } from "@/app/api/v1/finance/gold-silver/route";

describe("public gold and silver prices route", () => {
  beforeEach(() => {
    findFirst.mockReset();
  });

  it("does not serve admin-managed price changes from a shared cache", async () => {
    findFirst.mockResolvedValue({
      fine_gold: 150000,
      tejabi_gold: 145000,
      silver: 2000,
      date: new Date("2026-12-17T00:00:00.000Z"),
      source: "local audit fixture",
    });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: {
        gold: { tola_24k: 150000 },
        silver: { tola: 2000 },
        source: "local audit fixture",
      },
    });
  });
});
