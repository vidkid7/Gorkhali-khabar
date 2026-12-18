import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  create: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  requireRole: vi.fn(),
  auditLog: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    adPosition: {
      findMany: mocks.findMany,
      create: mocks.create,
      findUnique: mocks.findUnique,
      update: mocks.update,
      delete: mocks.delete,
    },
  },
}));

vi.mock("@/lib/auth-helpers", () => ({
  requireRole: mocks.requireRole,
  unauthorizedResponse: () => Response.json({ success: false }, { status: 401 }),
  forbiddenResponse: () => Response.json({ success: false }, { status: 403 }),
}));

vi.mock("@/lib/audit", () => ({ auditLog: mocks.auditLog }));

import { POST } from "@/app/api/v1/ads/positions/route";
import { DELETE, PATCH } from "@/app/api/v1/ads/positions/[id]/route";

const adminSession = { user: { id: "admin-test" } };
const existingPosition = {
  id: "position-test",
  name: "test-slot",
  type: "HEADER",
  width: 970,
  height: 90,
  is_active: true,
};

function jsonRequest(url: string, body: unknown, method: "POST" | "PATCH" = "POST") {
  return new NextRequest(url, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("ad position management routes", () => {
  beforeEach(() => {
    mocks.requireRole.mockResolvedValue({ error: null, session: adminSession });
    mocks.findUnique.mockResolvedValue(existingPosition);
    mocks.create.mockResolvedValue(existingPosition);
    mocks.update.mockResolvedValue(existingPosition);
    mocks.delete.mockResolvedValue(existingPosition);
    mocks.auditLog.mockResolvedValue(undefined);
  });

  afterEach(() => vi.clearAllMocks());

  it("creates a trimmed position with validated dimensions", async () => {
    const response = await POST(
      jsonRequest("http://localhost/api/v1/ads/positions", {
        name: "  audit-slot  ", type: "HEADER", width: "728", height: "90",
      }),
    );

    expect(response.status).toBe(201);
    expect(mocks.create).toHaveBeenCalledWith({
      data: { name: "audit-slot", type: "HEADER", width: 728, height: 90 },
    });
  });

  it.each([
    { body: { name: "  ", type: "HEADER" }, label: "empty name" },
    { body: { name: "valid", type: "UNKNOWN" }, label: "invalid type" },
    { body: { name: "valid", type: "HEADER", width: "12px" }, label: "non-integer width" },
    { body: { name: "valid", type: "HEADER", height: -1 }, label: "negative height" },
  ])("rejects invalid position input ($label)", async ({ body }) => {
    const response = await POST(jsonRequest("http://localhost/api/v1/ads/positions", body));
    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("requires an Admin to create a position", async () => {
    mocks.requireRole.mockResolvedValueOnce({ error: "forbidden", session: null });
    const response = await POST(
      jsonRequest("http://localhost/api/v1/ads/positions", { name: "test", type: "HEADER" }),
    );
    expect(response.status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("updates fields and audits the change", async () => {
    const response = await PATCH(
      jsonRequest("http://localhost/api/v1/ads/positions/position-test", { name: "  renamed  " }, "PATCH"),
      { params: Promise.resolve({ id: "position-test" }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({ where: { id: "position-test" }, data: { name: "renamed" } });
    expect(mocks.auditLog).toHaveBeenCalledWith(expect.objectContaining({ entity: "AdPosition", action: "UPDATE" }));
  });

  it("rejects invalid updates and does not write", async () => {
    const response = await PATCH(
      jsonRequest("http://localhost/api/v1/ads/positions/position-test", { is_active: "false" }, "PATCH"),
      { params: Promise.resolve({ id: "position-test" }) },
    );
    expect(response.status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("requires an Admin to update a position", async () => {
    mocks.requireRole.mockResolvedValueOnce({ error: "unauthorized", session: null });
    const response = await PATCH(
      jsonRequest("http://localhost/api/v1/ads/positions/position-test", { is_active: false }, "PATCH"),
      { params: Promise.resolve({ id: "position-test" }) },
    );
    expect(response.status).toBe(401);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("refuses deletion while ads are assigned", async () => {
    mocks.findUnique.mockResolvedValueOnce({ ...existingPosition, _count: { advertisements: 1 } });
    const response = await DELETE(
      new NextRequest("http://localhost/api/v1/ads/positions/position-test", { method: "DELETE" }),
      { params: Promise.resolve({ id: "position-test" }) },
    );
    expect(response.status).toBe(409);
    expect(mocks.delete).not.toHaveBeenCalled();
  });

  it("deletes an unassigned position and audits the change", async () => {
    mocks.findUnique.mockResolvedValueOnce({ ...existingPosition, _count: { advertisements: 0 } });
    const response = await DELETE(
      new NextRequest("http://localhost/api/v1/ads/positions/position-test", { method: "DELETE" }),
      { params: Promise.resolve({ id: "position-test" }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.delete).toHaveBeenCalledWith({ where: { id: "position-test" } });
    expect(mocks.auditLog).toHaveBeenCalledWith(expect.objectContaining({ entity: "AdPosition", action: "DELETE" }));
  });
});
