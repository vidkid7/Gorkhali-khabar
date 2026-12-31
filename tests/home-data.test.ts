import type { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  articleFindMany: vi.fn(),
  breakingNewsFindMany: vi.fn(),
  matchFindMany: vi.fn(),
  reelFindMany: vi.fn(),
  galleryFindMany: vi.fn(),
  homepageSectionFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: prismaMocks.queryRaw,
    article: { findMany: prismaMocks.articleFindMany },
    breakingNews: { findMany: prismaMocks.breakingNewsFindMany },
    match: { findMany: prismaMocks.matchFindMany },
    reel: { findMany: prismaMocks.reelFindMany },
    gallery: { findMany: prismaMocks.galleryFindMany },
    homepageSection: { findMany: prismaMocks.homepageSectionFindMany },
  },
}));

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(callback: T) => callback,
}));

import { getActiveHomepageSections, getPublicHomePayload } from "@/lib/home-data";

describe("direct homepage data queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMocks.queryRaw.mockResolvedValue([]);
    prismaMocks.articleFindMany.mockResolvedValue([]);
    prismaMocks.breakingNewsFindMany.mockResolvedValue([]);
    prismaMocks.matchFindMany.mockResolvedValue([]);
    prismaMocks.reelFindMany.mockResolvedValue([]);
    prismaMocks.galleryFindMany.mockResolvedValue([]);
    prismaMocks.homepageSectionFindMany.mockResolvedValue([]);
  });

  it("skips API-only queries and keeps article bodies out of homepage cards", async () => {
    const story = { title: "Story", slug: "story", homepage_position: 1, content: "<p>Intro</p>", content_en: "English" };
    prismaMocks.articleFindMany.mockResolvedValueOnce([story]);
    const page = await getPublicHomePayload("page");
    expect(prismaMocks.articleFindMany).toHaveBeenCalledTimes(4);
    for (const [query] of prismaMocks.articleFindMany.mock.calls) {
      expect(query.where).toMatchObject({ show_on_homepage: true, status: "PUBLISHED" });
    }
    expect(prismaMocks.articleFindMany).toHaveBeenCalledWith(expect.objectContaining({
      orderBy: [{ published_at: "desc" }, { short_id: "desc" }],
      omit: { content: true, content_en: true },
    }));
    expect(prismaMocks.queryRaw.mock.calls[0][0].join("")).toContain('a."show_on_homepage"');
    expect(prismaMocks.breakingNewsFindMany.mock.calls[0][0].where.AND[0].OR[1].article)
      .toMatchObject({ show_on_homepage: true, status: "PUBLISHED" });
    expect(prismaMocks.matchFindMany).not.toHaveBeenCalled();
    expect(page.featured[0].excerpt).toBe("Intro");
    expect(page.featured[0]).not.toHaveProperty("content");
    expect(page.featured[0]).not.toHaveProperty("content_en");

    prismaMocks.articleFindMany.mockResolvedValueOnce([story]);
    expect((await getPublicHomePayload()).featured[0]).toMatchObject(story);
    expect(prismaMocks.matchFindMany).toHaveBeenCalledOnce();
  });

  it("loads published homepage stories and groups province articles", async () => {
    const publishedAt = new Date("2026-12-08T12:00:00.000Z");
    const story = {
      id: "story-1",
      slug: "sample-story",
      title: "Sample story",
      title_en: "Sample story",
      excerpt: "Summary",
      excerpt_en: "Summary",
      homepage_position: 1,
      featured_image: null,
      reading_time: 2,
      published_at: publishedAt,
      view_count: 10,
      comment_count: 3,
      category: { id: "category-1", name: "समाचार", name_en: "News", slug: "samachar", color: "#c62828" },
      author: { name: "Reporter" },
    };
    const provinceStory = {
      ...story,
      id: "province-story",
      slug: "province-story",
      category: { ...story.category, slug: "bagmati-pradesh" },
    };
    const categoryStory = {
      id: story.id,
      title: story.title,
      title_en: story.title_en,
      slug: story.slug,
      excerpt: null,
      lead_intro: "<p>Health &amp; wellness</p><p>Second paragraph</p>",
      excerpt_en: story.excerpt_en,
      featured_image: story.featured_image,
      reading_time: story.reading_time,
      published_at: publishedAt,
      view_count: story.view_count,
      comment_count: story.comment_count,
      category_slug: "samachar",
      category_name: "समाचार",
      category_name_en: "News",
      category_color: "#c62828",
      author_name: "Reporter",
      category_rank: 1,
    };
    prismaMocks.queryRaw.mockResolvedValue([categoryStory, { ...categoryStory, category_slug: "new-topic" }]);

    prismaMocks.articleFindMany.mockImplementation((args: Prisma.ArticleFindManyArgs) => {
      const where = args.where as {
        category?: { slug?: string | { in?: string[] } };
        OR?: unknown;
        published_at?: { gte?: Date; lte?: Date; not?: null };
      };
      const slug = where.category?.slug;
      if (typeof slug === "object" && slug.in) return Promise.resolve([provinceStory]);
      if (slug === "samachar" || where.OR || where.published_at?.gte) {
        return Promise.resolve(args.skip ? [] : [story]);
      }
      if (where.published_at?.not === null) return Promise.resolve([story]);
      return Promise.resolve([]);
    });

    const payload = await getPublicHomePayload();

    expect(payload.featured[0]).toMatchObject({
      id: "story-1",
      published_at: publishedAt.toISOString(),
    });
    expect(payload.categoryGroups["new-topic"][0].slug).toBe("sample-story");
    expect(payload.categoryGroups.samachar[0].excerpt).toBe("Health & wellness Second paragraph");
    expect(payload.categoryGroups.samachar[0]).not.toHaveProperty("lead_intro");
    expect(payload.categoryGroups.samachar[0].slug).toBe("sample-story");
    expect(payload.provinceGroups.bagmati[0].slug).toBe("province-story");
    expect(payload.provinceGroups.koshi).toEqual([]);
    expect(prismaMocks.articleFindMany).toHaveBeenCalled();
  });

  it("applies public media filters and uses the first available photo for a placeholder cover", async () => {
    prismaMocks.galleryFindMany.mockResolvedValue([{
      id: "with-photo",
      cover_image: "/images/placeholder-news.svg",
      images: [{ id: "photo", url: "/images/test-photo.webp" }],
    }]);

    const { mediaHighlights } = await getPublicHomePayload();

    expect(prismaMocks.reelFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { is_active: true, video_url: { notIn: expect.arrayContaining(["/videos/demo-reel.mp4"]) } },
    }));
    expect(prismaMocks.galleryFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { is_active: true, OR: expect.any(Array) },
      include: { images: expect.objectContaining({ where: { NOT: expect.any(Array) } }) },
    }));
    expect(mediaHighlights.galleries).toEqual([{
      id: "with-photo",
      cover_image: "/images/test-photo.webp",
      images: [{ id: "photo" }],
    }]);
  });

  it("loads active homepage sections in editorial order", async () => {
    const sections = [{ id: "section-1", section_key: "latest", title: "Latest", title_en: null, category_slug: "samachar", layout: "featured", sort_order: 1, is_active: true }];
    prismaMocks.homepageSectionFindMany.mockResolvedValue(sections);

    await expect(getActiveHomepageSections()).resolves.toEqual(sections);
    expect(prismaMocks.homepageSectionFindMany).toHaveBeenCalledWith({
      where: { is_active: true },
      orderBy: { sort_order: "asc" },
    });
  });
});
