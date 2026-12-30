import { describe, expect, it } from "vitest";
import { readPagination } from "@/lib/pagination";
import { articleSchema, articleUpdateSchema } from "@/lib/validations";
import {
  buildPublicArticleByIdWhere,
  buildPublicArticleWhere,
  buildPublishedArticleByIdWhere,
} from "@/lib/public-articles";

describe("article request handling", () => {
  it("uses default pagination for invalid inputs", () => {
    expect(readPagination(new URLSearchParams("page=NaN&pageSize=2.5"), 20))
      .toEqual({ page: 1, pageSize: 20, skip: 0 });
  });

  it("bounds page size and offset to values Prisma can accept", () => {
    const result = readPagination(new URLSearchParams("page=900000000&pageSize=999"), 10);
    expect(result.pageSize).toBe(50);
    expect(result.skip).toBeLessThanOrEqual(2_147_483_647);
    expect(readPagination(new URLSearchParams("page=3&pageSize=5"), 10).skip).toBe(10);
  });

  it("preserves article visibility during partial edits and defaults new articles to draft", () => {
    expect(articleUpdateSchema.parse({ title: "Updated" })).toEqual({ title: "Updated" });
    expect(articleUpdateSchema.parse({ is_featured: false })).toEqual({ is_featured: false });
    expect(articleSchema.parse({ title: "New", slug: "new", category_id: "news", content: "Text" }))
      .toMatchObject({ status: "DRAFT", is_featured: false });
  });

  it("accepts a local or Cloudinary second photo and permits clearing it", () => {
    for (const homepage_second_image of [null, "/local.jpg", "https://res.cloudinary.com/test/image/upload/a.jpg"]) {
      expect(articleUpdateSchema.parse({ homepage_second_image })).toEqual({ homepage_second_image });
    }
    for (const homepage_second_image of ["", "//other.example", "javascript:alert(1)", "https://other.example/a.png"]) {
      expect(articleUpdateSchema.safeParse({ homepage_second_image }).success).toBe(false);
    }
  });

  it("includes English translations when searching published articles", () => {
    expect(buildPublicArticleWhere({ search: "DEVELOPMENT" })).toMatchObject({
      status: "PUBLISHED",
      OR: expect.arrayContaining([{ title_en: { contains: "DEVELOPMENT", mode: "insensitive" } }]),
    });
  });

  it("filters tag archives to published articles carrying the requested tag", () => {
    expect(buildPublicArticleWhere({ tag: "local-news" })).toEqual({
      status: "PUBLISHED",
      NOT: [
        { title: { contains: "नमुना समाचार" } },
        { slug: { startsWith: "demo-" } },
      ],
      tags: { some: { tag: { slug: "local-news" } } },
    });
  });

  it("keeps demo articles out of every public article query", () => {
    expect(buildPublicArticleWhere({})).toEqual({
      status: "PUBLISHED",
      NOT: [
        { title: { contains: "नमुना समाचार" } },
        { slug: { startsWith: "demo-" } },
      ],
    });
    expect(buildPublicArticleWhere({ search: "नमुना समाचार" }).NOT).toEqual([
      { title: { contains: "नमुना समाचार" } },
      { slug: { startsWith: "demo-" } },
    ]);
    expect(buildPublicArticleByIdWhere("article-1")).toMatchObject({
      id: "article-1",
      status: "PUBLISHED",
      NOT: [
        { title: { contains: "नमुना समाचार" } },
        { slug: { startsWith: "demo-" } },
      ],
    });
    expect(buildPublishedArticleByIdWhere("article-1")).toEqual({
      id: "article-1",
      status: "PUBLISHED",
    });
  });
});
