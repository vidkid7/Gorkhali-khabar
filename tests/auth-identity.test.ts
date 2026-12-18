import { beforeEach, describe, expect, it, vi } from "vitest";

const { createSupabaseServerClientMock, findUniqueMock, updateManyMock } = vi.hoisted(() => ({
  createSupabaseServerClientMock: vi.fn(),
  findUniqueMock: vi.fn(),
  updateManyMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: findUniqueMock, updateMany: updateManyMock } },
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
}));

describe("Supabase identity linking", () => {
  beforeEach(() => {
    createSupabaseServerClientMock.mockReset();
    findUniqueMock.mockReset();
    updateManyMock.mockReset();
  });

  it("links a legacy admin profile when Supabase confirms the email", async () => {
    createSupabaseServerClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "supabase-admin-1",
              email: "admin@example.test",
              email_confirmed_at: "2026-12-16T00:00:00.000Z",
              user_metadata: { name: "Local Admin" },
            },
          },
          error: null,
        }),
      },
    });

    const legacyAdmin = {
      id: "app-admin-1",
      supabase_user_id: null,
      name: "Admin",
      email: "admin@example.test",
      image: null,
      role: "ADMIN",
      emailVerified: new Date("2026-12-16T00:00:00.000Z"),
      is_active: true,
      session_version: 0,
    };
    const linkedAdmin = { ...legacyAdmin, supabase_user_id: "supabase-admin-1" };
    findUniqueMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(legacyAdmin)
      .mockResolvedValueOnce(linkedAdmin);

    const { auth } = await import("@/lib/auth");
    await expect(auth()).resolves.toMatchObject({
      user: { id: "app-admin-1", role: "ADMIN", email: "admin@example.test" },
    });
    expect(updateManyMock).toHaveBeenCalledWith({
      where: { id: "app-admin-1", supabase_user_id: null },
      data: {
        supabase_user_id: "supabase-admin-1",
        emailVerified: expect.any(Date),
      },
    });
  });

  it("does not link a legacy profile when Supabase has not confirmed the email", async () => {
    createSupabaseServerClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "supabase-unverified-1",
              email: "admin@example.test",
              email_confirmed_at: null,
              user_metadata: { name: "Local Admin" },
            },
          },
          error: null,
        }),
      },
    });
    findUniqueMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: "app-admin-1",
        supabase_user_id: null,
        is_active: true,
        role: "ADMIN",
      });

    const { auth } = await import("@/lib/auth");
    await expect(auth()).resolves.toBeNull();
    expect(updateManyMock).not.toHaveBeenCalled();
  });
});
