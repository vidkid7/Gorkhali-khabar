import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(callback: T) => callback,
}));

const prismaMocks = vi.hoisted(() => ({ findCategories: vi.fn(), articles: vi.fn(), count: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: { article: { findMany: prismaMocks.articles, count: prismaMocks.count }, category: { findMany: prismaMocks.findCategories } },
}));

import { getCategoryArticles, getPublicCategories } from "@/lib/category-archive";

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

it("shows newly published Health stories immediately and removes unpublished ones", async () => {
  const story = { category: { slug: "swasthya" }, author: null };
  prismaMocks.articles.mockResolvedValueOnce([]).mockResolvedValueOnce([
    { ...story, short_id: 96 }, { ...story, short_id: 95 },
  ]).mockResolvedValueOnce([]);
  prismaMocks.count.mockResolvedValueOnce(0).mockResolvedValueOnce(2).mockResolvedValueOnce(0);
  const load = () => getCategoryArticles("swasthya", 1, 12);
  expect((await load()).total).toBe(0);
  expect((await load()).articles.map(a => a.short_id)).toEqual([96, 95]);
  expect((await load()).articles).toEqual([]);
  expect(prismaMocks.articles).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({ category: { slug: "swasthya" }, status: "PUBLISHED", NOT: expect.any(Array) }),
    orderBy: [{ published_at: { sort: "desc", nulls: "last" } }, { short_id: "desc" }],
  }));
});
