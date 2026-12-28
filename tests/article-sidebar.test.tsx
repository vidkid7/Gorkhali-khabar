import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ArticleSidebar } from "@/components/articles/ArticleSidebar";

const { findMany, groupBy, settings } = vi.hoisted(() => ({
  findMany: vi.fn(), groupBy: vi.fn(), settings: { language: "en", features_comments: true },
}));
vi.mock("@/lib/prisma", () => ({ prisma: { article: { findMany }, comment: { groupBy } } }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/contexts/LanguageContext", () => ({
  useLanguage: () => settings, toNepaliDigits: (n: number) => String(n).replace(/\d/g, d => "०१२३४५६७८९"[Number(d)]),
}));
vi.mock("@/contexts/SiteConfigContext", () => ({ useSiteConfig: () => ({ config: settings }) }));

it("links to distinct public posts, omits the current story and ranks approved discussions", async () => {
  const stories = Array.from({ length: 10 }, (_, i) => ({
    id: String(i), short_id: i + 1, slug: "post-" + i, title: "लेख " + i, title_en: "Story " + i,
    featured_image: i === 1 ? "/photo.jpg" : null,
  }));
  findMany.mockResolvedValueOnce(stories.slice(0, 6)).mockResolvedValueOnce(stories);
  groupBy.mockResolvedValue(stories.map((s, i) => ({ article_id: s.id, _count: { id: 10 - i } })));
  const sidebar = await ArticleSidebar({ currentId: "0" });
  const { rerender } = render(sidebar);
  expect(groupBy.mock.calls[0][0].where).toMatchObject({ status: "APPROVED", article: { status: "PUBLISHED", NOT: expect.any(Array) } });
  const read = within(screen.getByRole("region", { name: "Most read" }));
  expect(read.getAllByRole("link")).toHaveLength(5);
  expect(read.getByText("Story 1").closest("a")).toHaveAttribute("href", "/p/2");
  expect(screen.queryByText("Story 0")).toBeNull();
  expect(screen.getAllByText("Story 1")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "Story 6, 4 comments" })).toHaveAttribute("href", "/p/7");
  expect(screen.getByRole("link", { name: /Calendar/ })).toHaveAttribute("href", "/patro");
  settings.language = "ne";
  settings.features_comments = false;
  rerender(<div>{sidebar}</div>);
  expect(screen.getByText("धेरै पढिएका")).toBeVisible();
  expect(screen.getByText("लेख 1")).toBeVisible();
  expect(screen.queryByText("धेरै कमेन्ट गरिएका")).toBeNull();
});
