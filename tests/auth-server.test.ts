import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, findUniqueMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  findUniqueMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ auth: authMock }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: findUniqueMock } },
}));

describe("server authorization", () => {
  beforeEach(() => {
    authMock.mockReset();
    findUniqueMock.mockReset();
  });

  it("reads the signed session and enforces role membership", async () => {
    authMock.mockResolvedValue({
      user: {
        id: "editor-1",
        name: "Editor",
        email: "editor@example.test",
        image: null,
        role: "EDITOR",
        email_verified: "2026-01-01T00:00:00.000Z",
        session_version: 1,
      },
    });
    findUniqueMock.mockResolvedValue({
      role: "EDITOR",
      is_active: true,
      session_version: 1,
      emailVerified: new Date("2026-01-01T01:00:00.000Z"),
    });
    const { requireRole } = await import("@/lib/auth-helpers");

    await expect(requireRole(["EDITOR"])).resolves.toMatchObject({
      error: null,
      session: {
        user: {
          role: "EDITOR",
          email_verified: "2026-01-01T01:00:00.000Z",
        },
      },
    });
    await expect(requireRole(["ADMIN"])).resolves.toMatchObject({
      error: "forbidden",
      session: null,
    });
  });

  it("returns unauthorized when there is no signed session", async () => {
    authMock.mockResolvedValue(null);
    const { requireAuth } = await import("@/lib/auth-helpers");

    await expect(requireAuth()).resolves.toEqual({
      error: "unauthorized",
      session: null,
    });
  });

  it.each([
    ["the account is inactive", { role: "EDITOR", is_active: false, session_version: 1 }],
    ["the role changed", { role: "ADMIN", is_active: true, session_version: 1 }],
    ["the session version changed", { role: "EDITOR", is_active: true, session_version: 2 }],
  ])("rejects a session when %s", async (_reason, currentUser) => {
    authMock.mockResolvedValue({
      user: {
        id: "editor-1",
        name: "Editor",
        email: "editor@example.test",
        image: null,
        role: "EDITOR",
        email_verified: null,
        session_version: 1,
      },
    });
    findUniqueMock.mockResolvedValue(currentUser);
    const { requireAuth } = await import("@/lib/auth-helpers");

    await expect(requireAuth()).resolves.toEqual({
      error: "unauthorized",
      session: null,
    });
  });
});
