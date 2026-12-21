/* @vitest-environment node */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  count: vi.fn(),
  findMany: vi.fn(),
  requireRole: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { contactMessage: { count: db.count, findMany: db.findMany } } }));
vi.mock("@/lib/auth-helpers", () => ({ requireRole: db.requireRole }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(to); } }));

import InboxPage from "@/app/admin/inbox/page";

const props = { searchParams: Promise.resolve({}) };

describe("contact inbox", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("checks the role before looking up a private message", async () => {
    db.requireRole.mockResolvedValue({ error: "forbidden" });
    await expect(InboxPage(props)).rejects.toThrow("/admin");
    expect(db.requireRole).toHaveBeenCalledWith(["ADMIN", "EDITOR"]);
    expect(db.count).not.toHaveBeenCalled();
    expect(db.findMany).not.toHaveBeenCalled();
  });

  it("renders the saved message as text for permitted staff", async () => {
    db.requireRole.mockResolvedValue({ error: null });
    db.count.mockResolvedValue(1);
    db.findMany.mockResolvedValue([{
      id: "qa-contact",
      name: "Inbox checker",
      email: "qa@example.test",
      topic: "correction",
      message: "The title has a <typo>.",
      created_at: new Date("2026-06-20T08:30:00Z"),
    }]);
    const html = renderToStaticMarkup(await InboxPage(props));
    expect(html).toContain("qa@example.test");
    expect(html).toContain("The title has a &lt;typo&gt;.");
    expect(html).not.toContain("<typo>");
  });
});
