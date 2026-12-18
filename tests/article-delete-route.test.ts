import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const tx = {
    article: { delete: vi.fn() },
    articleTag: { deleteMany: vi.fn() },
    bookmark: { deleteMany: vi.fn() },
    breakingNews: { updateMany: vi.fn() },
    comment: { findMany: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
    commentVote: { deleteMany: vi.fn() },
    pageView: { updateMany: vi.fn() },
  };

  return {
    tx,
    articleFindUnique: vi.fn(),
    transaction: vi.fn(),
    requireRole: vi.fn(),
    auditLog: vi.fn(),
    cacheDel: vi.fn(),
    revalidatePath: vi.fn(),
    revalidateTag: vi.fn(),
  };
});

vi.mock("@/lib/prisma", () => ({
  prisma: { article: { findUnique: mocks.articleFindUnique }, $transaction: mocks.transaction },
}));
vi.mock("@/lib/auth-helpers", () => ({
  requireRole: mocks.requireRole,
  unauthorizedResponse: () => Response.json({ success: false }, { status: 401 }),
  forbiddenResponse: () => Response.json({ success: false }, { status: 403 }),
}));
vi.mock("@/lib/audit", () => ({ auditLog: mocks.auditLog }));
vi.mock("@/lib/redis", () => ({ cacheDel: mocks.cacheDel }));
vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
  revalidateTag: mocks.revalidateTag,
}));

import { DELETE } from "@/app/api/v1/articles/[id]/route";

const article = { id: "article-audit", title: "Audit fixture", slug: "audit-fixture" };

describe("article delete route", () => {
  beforeEach(() => {
    mocks.requireRole.mockResolvedValue({ error: null, session: { user: { id: "admin-audit" } } });
    mocks.articleFindUnique.mockResolvedValue(article);
    mocks.auditLog.mockResolvedValue(undefined);
    mocks.cacheDel.mockResolvedValue(undefined);
    mocks.tx.comment.findMany.mockResolvedValue([{ id: "comment-audit" }]);
    mocks.transaction.mockImplementation((work: (tx: typeof mocks.tx) => Promise<unknown>) => work(mocks.tx));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("removes dependent records transactionally, preserves page views, and invalidates public caches", async () => {
    const response = await DELETE(new NextRequest("http://localhost/api/v1/articles/article-audit", { method: "DELETE" }), {
      params: Promise.resolve({ id: article.id }),
    });

    expect(response.status).toBe(200);
    expect(mocks.tx.commentVote.deleteMany).toHaveBeenCalledWith({ where: { comment_id: { in: ["comment-audit"] } } });
    expect(mocks.tx.comment.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["comment-audit"] } },
      data: { parent_id: null },
    });
    expect(mocks.tx.comment.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["comment-audit"] } } });
    expect(mocks.tx.articleTag.deleteMany).toHaveBeenCalledWith({ where: { article_id: article.id } });
    expect(mocks.tx.bookmark.deleteMany).toHaveBeenCalledWith({ where: { article_id: article.id } });
    expect(mocks.tx.breakingNews.updateMany).toHaveBeenCalledWith({
      where: { article_id: article.id },
      data: { is_active: false, article_id: null },
    });
    expect(mocks.tx.pageView.updateMany).toHaveBeenCalledWith({ where: { article_id: article.id }, data: { article_id: null } });
    expect(mocks.tx.article.delete).toHaveBeenCalledWith({ where: { id: article.id } });
    expect(mocks.auditLog).toHaveBeenCalledWith(expect.objectContaining({ action: "DELETE", entity: "Article", entityId: article.id }));
    expect(mocks.revalidateTag).toHaveBeenCalledWith("public-tag-articles", { expire: 0 });
    expect(mocks.revalidateTag).toHaveBeenCalledWith("public-home", { expire: 0 });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("does not touch article data without admin authorization", async () => {
    mocks.requireRole.mockResolvedValueOnce({ error: "forbidden", session: null });

    const response = await DELETE(new NextRequest("http://localhost/api/v1/articles/article-audit", { method: "DELETE" }), {
      params: Promise.resolve({ id: article.id }),
    });

    expect(response.status).toBe(403);
    expect(mocks.articleFindUnique).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
