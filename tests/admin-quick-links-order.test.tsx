import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminQuickLinksPage from "@/app/admin/quick-links/page";
import { POST } from "@/app/api/v1/admin/quick-links/reorder/route";

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  transaction: vi.fn(),
  findMany: vi.fn(),
  update: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("@/lib/auth-helpers", () => ({
  requireRole: mocks.requireRole,
  unauthorizedResponse: () => Response.json({ success: false }, { status: 401 }),
  forbiddenResponse: () => Response.json({ success: false }, { status: 403 }),
  notFoundResponse: () => Response.json({ success: false }, { status: 404 }),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));

const endpoint = "/api/v1/admin/quick-links/reorder";
const alpha = {
  id: "alpha", slug: "alpha", href: "/one", title_ne: "Alpha", title_en: "Alpha",
  sort_order: 0, accent_color: "#c62828", icon_key: "CalendarDays", is_active: true,
};
const beta = { ...alpha, id: "beta", slug: "beta", href: "/two", title_ne: "Beta", title_en: "Beta" };

function moveRequest(body: Record<string, unknown>) {
  return new NextRequest(`http://localhost${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireRole.mockResolvedValue({ error: null, session: { user: { id: "qa-admin" } } });
  mocks.transaction.mockImplementation(async (work) => work({
    quickLink: { findMany: mocks.findMany, update: mocks.update },
    auditLog: { create: mocks.audit },
  }));
  mocks.findMany.mockResolvedValue([{ ...alpha }, { ...beta }]);
});

afterEach(() => vi.unstubAllGlobals());

describe("admin quick links reorder", () => {
  it("moves tied items in one serializable transaction and records the new order", async () => {
    const response = await POST(moveRequest({ id: "alpha", neighborId: "beta", direction: "down" }));

    expect(response.status).toBe(200);
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: "alpha" }, data: { sort_order: 1 },
    });
    expect(mocks.audit).toHaveBeenCalledWith({ data: expect.objectContaining({
      admin_id: "qa-admin",
      old_value: { order: ["alpha", "beta"] },
      new_value: { order: ["beta", "alpha"] },
    }) });
  });

  it("rejects a stale move without writing even when it is a retry of an earlier move", async () => {
    mocks.findMany.mockResolvedValue([{ ...beta }, { ...alpha, sort_order: 1 }]);

    const response = await POST(moveRequest({ id: "alpha", neighborId: "beta", direction: "down" }));

    expect(response.status).toBe(409);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });

  it.each([["unauthorized", 401], ["forbidden", 403]])("does not run a %s swap", async (error, status) => {
    mocks.requireRole.mockResolvedValue({ error, session: null });

    const response = await POST(moveRequest({ id: "alpha", neighborId: "beta", direction: "down" }));

    expect(response.status).toBe(status);
    expect(mocks.requireRole).toHaveBeenCalledWith(["ADMIN"]);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("moves down, reloads, moves back up, and disables out of bounds buttons", async () => {
    let links = [alpha, beta];
    const fetchMock = vi.fn(async (path: string, options?: RequestInit) => {
      if (path === endpoint && options?.method === "POST") {
        links = [{ ...links[1], sort_order: 0 }, { ...links[0], sort_order: 1 }];
        return Response.json({ success: true });
      }
      return Response.json({ success: true, data: links });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<AdminQuickLinksPage />);

    const heading = await screen.findByRole("heading", { name: "Alpha / Alpha" });
    const alphaCard = () => within(screen.getByRole("heading", { name: "Alpha / Alpha" }).closest("article")!);
    expect(heading).toBeInTheDocument();
    expect(alphaCard().getByRole("button", { name: "Move up" })).toBeDisabled();
    fireEvent.click(alphaCard().getByRole("button", { name: "Move down" }));
    await waitFor(() => expect(alphaCard().getByRole("button", { name: "Move down" })).toBeDisabled());
    expect(fetchMock).toHaveBeenCalledWith(endpoint, expect.objectContaining({
      method: "POST", body: JSON.stringify({ id: "alpha", neighborId: "beta", direction: "down" }),
    }));
    fireEvent.click(alphaCard().getByRole("button", { name: "Move up" }));
    await waitFor(() => expect(alphaCard().getByRole("button", { name: "Move up" })).toBeDisabled());
    expect(fetchMock).toHaveBeenCalledWith(endpoint, expect.objectContaining({
      method: "POST", body: JSON.stringify({ id: "alpha", neighborId: "beta", direction: "up" }),
    }));
  });
});
