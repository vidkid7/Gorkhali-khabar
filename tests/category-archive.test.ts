import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(callback: T) => callback,
}));

const prismaMocks = vi.hoisted(() => ({ findCategories: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: { category: { findMany: prismaMocks.findCategories } },
}));

import { getPublicCategories } from "@/lib/category-archive";

describe("public category index query", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns active categories in editorial order with public fields only", async () => {
    const categories = [{ id: "category-1", name: "समाचार", slug: "samachar" }];
    prismaMocks.findCategories.mockResolvedValue(categories);

    await expect(getPublicCategories()).resolves.toEqual(categories);
    expect(prismaMocks.findCategories).toHaveBeenCalledWith({
      where: { is_active: true },
      orderBy: [{ sort_order: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        name_en: true,
        slug: true,
        description: true,
        color: true,
      },
    });
  });
});
