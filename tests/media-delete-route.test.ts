import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { findUnique, deleteMedia, requireRole, auditLog, getStorageProvider, storageDelete } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  deleteMedia: vi.fn(),
  requireRole: vi.fn(),
  auditLog: vi.fn(),
  getStorageProvider: vi.fn(),
  storageDelete: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { mediaFile: { findUnique, delete: deleteMedia } },
}));
vi.mock("@/lib/auth-helpers", () => ({
  requireRole,
  unauthorizedResponse: () => new Response(null, { status: 401 }),
  forbiddenResponse: () => new Response(null, { status: 403 }),
}));
vi.mock("@/lib/audit", () => ({ auditLog }));
vi.mock("@/lib/storage", () => ({ getStorageProvider }));

import { DELETE } from "@/app/api/v1/media/[id]/route";

const adminSession = { user: { id: "admin-test-id", role: "ADMIN" } };
const mediaFile = {
  id: "media-test-id",
  original_name: "audit-image.jpg",
  mime_type: "image/jpeg",
  url: "https://placehold.co/600x400.jpg",
  variants: null,
};

function request() {
  return new NextRequest("http://localhost/api/v1/media/media-test-id", { method: "DELETE" });
}

describe("DELETE /api/v1/media/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireRole.mockResolvedValue({ error: null, session: adminSession });
    findUnique.mockResolvedValue(mediaFile);
    deleteMedia.mockResolvedValue({ id: mediaFile.id });
    auditLog.mockResolvedValue(undefined);
    storageDelete.mockResolvedValue(undefined);
    getStorageProvider.mockReturnValue({ delete: storageDelete });
  });

  it("deletes a URL reference without requiring storage credentials", async () => {
    getStorageProvider.mockImplementation(() => {
      throw new Error("Cloudinary credentials are unavailable");
    });

    const response = await DELETE(request(), { params: Promise.resolve({ id: mediaFile.id }) });

    expect(response.status).toBe(200);
    expect(getStorageProvider).not.toHaveBeenCalled();
    expect(deleteMedia).toHaveBeenCalledWith({ where: { id: mediaFile.id } });
    expect(auditLog).toHaveBeenCalled();
  });

  it("deletes an owned Cloudinary upload before removing its record", async () => {
    const cloudinaryFile = {
      ...mediaFile,
      variants: { cloudinary_public_id: "gorkhali-khabar/images/audit-image" },
    };
    findUnique.mockResolvedValue(cloudinaryFile);

    const response = await DELETE(request(), { params: Promise.resolve({ id: mediaFile.id }) });

    expect(response.status).toBe(200);
    expect(storageDelete).toHaveBeenCalledWith(
      cloudinaryFile.url,
      "gorkhali-khabar/images/audit-image",
      "image",
    );
    expect(deleteMedia).toHaveBeenCalledWith({ where: { id: mediaFile.id } });
  });

  it("deletes a known local upload through the configured provider", async () => {
    const localFile = { ...mediaFile, url: "/uploads/audit-image.jpg" };
    findUnique.mockResolvedValue(localFile);

    const response = await DELETE(request(), { params: Promise.resolve({ id: mediaFile.id }) });

    expect(response.status).toBe(200);
    expect(storageDelete).toHaveBeenCalledWith(localFile.url, undefined, "image");
  });
});
