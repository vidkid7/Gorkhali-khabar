import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(callback: T) => callback,
}));

const prismaMocks = vi.hoisted(() => ({
  findTag: vi.fn(),
  findArticles: vi.fn(),
  countArticles: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    tag: { findUnique: prismaMocks.findTag },
    article: {
      findMany: prismaMocks.findArticles,
      count: prismaMocks.countArticles,
    },
  },
}));

import { getPublicTag, getPublicTagArticles } from "@/lib/tag-archive";

describe("public tag archive queries", () => {
  beforeEach(() => vi.clearAllMocks());

  it("looks up tags by slug with only public metadata", async () => {
    const tag = { id: "tag-1", name: "ब्रेकिङ", name_en: "Breaking", slug: "breaking" };
    prismaMocks.findTag.mockResolvedValue(tag);

    await expect(getPublicTag("breaking")).resolves.toEqual(tag);
    expect(prismaMocks.findTag).toHaveBeenCalledWith({
      where: { slug: "breaking" },
      select: { id: true, name: true, name_en: true, slug: true },
    });
  });

  it("filters to published tag articles and returns paginated totals", async () => {
    const articles = [{ id: "article-13", slug: "article-13" }];
    prismaMocks.findArticles.mockResolvedValue(articles);
    prismaMocks.countArticles.mockResolvedValue(25);

    await expect(getPublicTagArticles("breaking", 2)).resolves.toEqual({
      articles,
      total: 25,
      totalPages: 3,
    });

    const where = {
      status: "PUBLISHED",
      tags: { some: { tag: { slug: "breaking" } } },
    };
    expect(prismaMocks.findArticles).toHaveBeenCalledWith(expect.objectContaining({
      where,
      skip: 12,
      take: 12,
      orderBy: { published_at: "desc" },
    }));
    expect(prismaMocks.countArticles).toHaveBeenCalledWith({ where });
  });
});
