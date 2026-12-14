import { describe, expect, it, vi } from "vitest";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock("@/lib/prisma", () => ({
  prisma: { article: { findFirst } },
}));

vi.mock("@/lib/auth-helpers", () => ({
  notFoundResponse: (message: string) =>
    new Response(JSON.stringify({ success: false, error: message }), { status: 404 }),
}));

import { GET } from "@/app/api/v1/articles/slug/[slug]/route";

describe("public article slug route", () => {
  it("excludes demo articles from direct public lookup", async () => {
    findFirst.mockResolvedValue(null);

    const response = await GET(new Request("http://localhost/api/v1/articles/slug/demo-sample"), {
      params: Promise.resolve({ slug: "demo-sample" }),
    });

    expect(response.status).toBe(404);
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        slug: "demo-sample",
        status: "PUBLISHED",
        NOT: [
          { title: { contains: "नमुना समाचार" } },
          { slug: { startsWith: "demo-" } },
        ],
      },
    }));
  });
});
