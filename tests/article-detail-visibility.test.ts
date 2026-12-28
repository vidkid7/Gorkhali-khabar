import { articleShareUrl, canonicalUrl } from "@/lib/seo";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ArticlePage, { generateMetadata } from "@/app/articles/[slug]/page";

const { findFirst, persistentCache } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  persistentCache: vi.fn(<T,>(loader: T) => loader),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { article: { findFirst } } }));
vi.mock("next/cache", () => ({ unstable_cache: persistentCache }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error("Redirect " + path); },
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
    // Only related stories and sidebar rankings may use the persistent cache.
    expect(persistentCache).toHaveBeenCalledTimes(2);
  });

  it("does not report an outage as a missing article", async () => {
    const outage = new Error("Database unavailable");
    findFirst.mockRejectedValueOnce(outage);

    await expect(ArticlePage(props)).rejects.toBe(outage);
  });
});

it("redirects a Nepali slug to a stable short URL and keeps social metadata short", async () => {
  const article = { short_id: 95, slug: "घरेलु-उपाय", title: "घरेलु उपाय", tags: [] };
  findFirst.mockResolvedValue(article);
  await expect(ArticlePage({ params: Promise.resolve({ slug: encodeURIComponent(article.slug) }) }))
    .rejects.toThrow("Redirect /p/95");
  const meta = await generateMetadata({ params: Promise.resolve({ code: "95" }) });
  expect(meta.alternates?.canonical).toMatch(/\/p\/95$/);
  expect(meta.openGraph?.url).toBe(meta.alternates?.canonical);
  expect(findFirst).toHaveBeenLastCalledWith(expect.objectContaining({
    where: { short_id: 95, status: "PUBLISHED", NOT: expect.any(Array) },
  }));
});

it.each(["0", "01", "-2", "1e2", "2147483648"])("rejects invalid short ID %s before querying", async (code) => {
  await expect(ArticlePage({ params: Promise.resolve({ code }) })).rejects.toThrow("Not found");
  expect(findFirst).not.toHaveBeenCalled();
});

it("shares the compact publisher URL and keeps the canonical www address", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://gorkhali-khabar.vercel.app");
  try {
    expect(articleShareUrl("/p/95")).toBe("https://gorkhalikhabar.com/p/95");
    expect(canonicalUrl("/p/95")).toBe("https://www.gorkhalikhabar.com/p/95");
  } finally {
    vi.unstubAllEnvs();
  }
});
