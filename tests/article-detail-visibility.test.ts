import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import ArticlePage, { generateMetadata } from "@/app/articles/[slug]/page";

const { get, persistentCache } = vi.hoisted(() => ({
  get: vi.fn(),
  persistentCache: vi.fn(<T,>(loader: T) => loader),
}));

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/api/client")>(),
  apiClient: { get },
}));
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
  get.mockReset();
});

describe("article detail visibility", () => {
  it("checks visibility again after an article is unpublished", async () => {
    get.mockResolvedValueOnce({ slug, title: "QA article" });
    get.mockRejectedValueOnce(new ApiError("Article not found", 404));

    expect(await generateMetadata(props)).toMatchObject({ title: "QA article" });
    await expect(ArticlePage(props)).rejects.toThrow("Not found");
    expect(get.mock.calls).toEqual([
      ["/api/v1/articles/slug/qa-visibility", { cache: "no-store" }],
      ["/api/v1/articles/slug/qa-visibility", { cache: "no-store" }],
    ]);
    // The persistent cache is only used for related stories.
    expect(persistentCache).toHaveBeenCalledTimes(1);
  });

  it("does not report an outage as a missing article", async () => {
    const outage = new ApiError("Service temporarily unavailable", 502);
    get.mockRejectedValueOnce(outage);

    await expect(ArticlePage(props)).rejects.toBe(outage);
  });
});
