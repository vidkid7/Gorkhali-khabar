import { beforeEach, describe, expect, it, vi } from "vitest";
import ArticlePage, { generateMetadata } from "@/app/articles/[slug]/page";

const { findFirst, persistentCache } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  persistentCache: vi.fn(<T,>(loader: T) => loader),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { article: { findFirst } } }));
vi.mock("next/cache", () => ({ unstable_cache: persistentCache }));
vi.mock("next/navigation", () => ({
  notFound: () => { throw new Error("Not found"); },
}));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));
vi.mock("@/components/articles/ArticleCard", () => ({ ArticleCard: () => null }));
vi.mock("@/components/articles/ArticleContent", () => ({ ArticleContent: () => null }));
vi.mock("@/components/ads/AdSlot", () => ({ AdSlot: () => null }));

const slug = "qa-visibility";
const props = { params: Promise.resolve({ slug }) };

beforeEach(() => {
  findFirst.mockReset();
});

describe("article detail visibility", () => {
  it("checks visibility again after an article is unpublished", async () => {
    findFirst.mockResolvedValueOnce({ slug, title: "QA article", tags: [] });
    findFirst.mockResolvedValueOnce(null);

    expect(await generateMetadata(props)).toMatchObject({ title: "QA article" });
    await expect(ArticlePage(props)).rejects.toThrow("Not found");
    expect(findFirst).toHaveBeenCalledTimes(2);
    expect(findFirst).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { slug, status: "PUBLISHED", NOT: expect.any(Array) },
    }));
    // The persistent cache is only used for related stories.
    expect(persistentCache).toHaveBeenCalledTimes(1);
  });

  it("does not report an outage as a missing article", async () => {
    const outage = new Error("Database unavailable");
    findFirst.mockRejectedValueOnce(outage);

    await expect(ArticlePage(props)).rejects.toBe(outage);
  });
});
