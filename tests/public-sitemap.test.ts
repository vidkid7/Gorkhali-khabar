import { expect, it, vi } from "vitest";

const { findArticles } = vi.hoisted(() => ({ findArticles: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  default: { article: { findMany: findArticles }, category: { findMany: vi.fn().mockResolvedValue([]) } },
}));

import sitemap from "@/app/sitemap";

it("uses the same published, non-demo article filter as public pages", async () => {
  findArticles.mockResolvedValue([{ slug: "published-news", updated_at: new Date() }]);
  const entries = await sitemap();

  expect(findArticles).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      status: "PUBLISHED",
      NOT: [
        { title: { contains: "नमुना समाचार" } },
        { slug: { startsWith: "demo-" } },
      ],
    },
  }));
  expect(entries.some(({ url }) => url.endsWith("/articles/published-news"))).toBe(true);
});
