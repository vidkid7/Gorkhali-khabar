import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { webStory: { findMany: mocks.findMany, count: mocks.count, findFirst: mocks.findFirst } } }));

import { GET as listStories } from "@/app/api/v1/web-stories/route";
import { GET as getStory } from "@/app/api/v1/web-stories/[slug]/route";

describe("public Web Stories routes", () => {
  beforeEach(() => {
    mocks.findMany.mockResolvedValue([]);
    mocks.count.mockResolvedValue(0);
    mocks.findFirst.mockResolvedValue(null);
  });
  afterEach(() => vi.clearAllMocks());

  it("lists active stories only with pagination", async () => {
    const response = await listStories(new NextRequest("http://localhost/api/v1/web-stories?page=2&pageSize=5"));
    expect(response.status).toBe(200);
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { is_active: true, NOT: { slug: { startsWith: "demo-" } } }, skip: 5, take: 5 }));
    expect(mocks.count).toHaveBeenCalledWith({ where: { is_active: true, NOT: { slug: { startsWith: "demo-" } } } });
  });

  it("returns 404 for inactive or missing slugs", async () => {
    const response = await getStory(new Request("http://localhost/api/v1/web-stories/hidden"), { params: Promise.resolve({ slug: "hidden" }) });
    expect(response.status).toBe(404);
    expect(mocks.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { is_active: true, NOT: { slug: { startsWith: "demo-" } }, slug: "hidden" } }));
  });

  it("returns only an active story by slug", async () => {
    mocks.findFirst.mockResolvedValue({ id: "story-1", slug: "visible", is_active: true, slides: [] });
    const response = await getStory(new Request("http://localhost/api/v1/web-stories/visible"), { params: Promise.resolve({ slug: "visible" }) });
    expect(response.status).toBe(200);
    expect((await response.json()).data.slug).toBe("visible");
  });
});
