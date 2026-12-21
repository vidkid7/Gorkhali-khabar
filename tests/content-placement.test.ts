/* @vitest-environment node */
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ findFirst: vi.fn(), findMany: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { contentPage: db } }));

import { GET } from "@/app/api/v1/content-blocks/route";
import { hasValidPlacement, isPublicContentPath } from "@/lib/content-placement";
import { findManagedPage, findPublishedContentPage } from "@/lib/public-content-pages";

describe("managed editorial placements", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("supports a public path, preserves protected routes, and limits page replacements", () => {
    expect(isPublicContentPath("/articles/%E0%A4%96%E0%A4%AC%E0%A4%B0")).toBe(true);
    expect(isPublicContentPath("/%61dmin/settings")).toBe(false);
    expect(isPublicContentPath("/%2f%2fevil")).toBe(false);
    expect(hasValidPlacement("/contact", "replace")).toBe(false);
    expect(hasValidPlacement("/contact", "after")).toBe(true);
    expect(hasValidPlacement("/services", "replace")).toBe(true);
    expect(hasValidPlacement("/news", "footer")).toBe(false);
  });

  it("returns sanitized published blocks for the current route and the shared footer", async () => {
    db.findMany.mockResolvedValue([{ slug: "notice", title: "Notice", body: "<script>bad</script><p>Useful notice</p>", body_en: null, placement: "before" }]);
    const result = await GET(new Request("http://localhost/api/v1/content-blocks?path=%2Fnews"));
    expect(result.status).toBe(200);
    expect(result.headers.get("Cache-Control")).toBe("no-store");
    expect(db.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { is_published: true, OR: [{ target_path: "/news", placement: { in: ["before", "after"] } }, { target_path: "/", placement: "footer" }] },
    }));
    expect((await result.json()).data[0].body).toBe("<p>Useful notice</p>");
  });

  it("uses default route content when there is no replacement and restricts standalone pages", async () => {
    db.findFirst.mockResolvedValue(null);
    await expect(findManagedPage("/about")).resolves.toBeNull();
    expect(db.findFirst).toHaveBeenLastCalledWith(expect.objectContaining({ where: { target_path: "/about", placement: "replace", is_published: true } }));
    await expect(findPublishedContentPage("sponsor")).resolves.toBeNull();
    expect(db.findFirst).toHaveBeenLastCalledWith(expect.objectContaining({ where: { slug: "sponsor", target_path: null, is_published: true } }));
  });
});
