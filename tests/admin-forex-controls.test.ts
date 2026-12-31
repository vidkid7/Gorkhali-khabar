import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, POST, PUT } from "@/app/api/v1/admin/forex/route";

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { forexRate: { create: mocks.create, update: mocks.update, delete: mocks.remove } },
}));
vi.mock("@/lib/auth-helpers", () => ({
  requireRole: mocks.requireRole,
  unauthorizedResponse: () => Response.json({ success: false }, { status: 401 }),
  forbiddenResponse: () => Response.json({ success: false }, { status: 403 }),
}));

const endpoint = "http://localhost/api/v1/admin/forex";
const rate = { date: "2026-12-21", currency: "usd", currency_name: "US Dollar", unit: 1, buy: 141, sell: 142 };

function request(method: "POST" | "PUT" | "DELETE", data?: unknown, query = "") {
  return new NextRequest(endpoint + query, {
    method,
    ...(data === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  });
}

function roleAs(role: "READER" | "AUTHOR" | "EDITOR" | "ADMIN") {
  mocks.requireRole.mockImplementation(async (accepted: string[]) => ({
    error: accepted.includes(role) ? null : "forbidden",
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("admin forex write controls", () => {
  it.each(["ADMIN", "EDITOR"] as const)("saves valid new and edited rates as %s", async (role) => {
    roleAs(role);
    expect((await POST(request("POST", rate))).status).toBe(200);
    expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      date: new Date(rate.date), currency: "USD", unit: 1, buy: 141, sell: 142,
    }) });

    expect((await PUT(request("PUT", { id: "qa-rate", ...rate, buy: 140 }))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "qa-rate" }, data: expect.objectContaining({ buy: 140, currency: "USD" }),
    });
  });

  it("checks invalid input before writing and requires a record id on edits", async () => {
    roleAs("EDITOR");
    expect((await POST(request("POST", { ...rate, currency: "" }))).status).toBe(400);
    expect((await PUT(request("PUT", rate))).status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it.each(["AUTHOR", "READER"] as const)("denies saves as %s", async (role) => {
    roleAs(role);
    expect((await POST(request("POST", rate))).status).toBe(403);
    expect((await PUT(request("PUT", { id: "qa-rate", ...rate }))).status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("allows only Admin to delete, and deletes precisely the requested rate", async () => {
    roleAs("EDITOR");
    expect((await DELETE(request("DELETE", undefined, "?id=qa-rate"))).status).toBe(403);
    expect(mocks.remove).not.toHaveBeenCalled();

    roleAs("ADMIN");
    expect((await DELETE(request("DELETE"))).status).toBe(400);
    expect(mocks.remove).not.toHaveBeenCalled();
    expect((await DELETE(request("DELETE", undefined, "?id=qa-rate"))).status).toBe(200);
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith({ where: { id: "qa-rate" } });
  });
});
