/* @vitest-environment node */
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  galleryList: vi.fn(),
  galleryCount: vi.fn(),
  galleryDetail: vi.fn(),
  galleryUpdate: vi.fn(),
  reelList: vi.fn(),
  reelCount: vi.fn(),
  reelDetail: vi.fn(),
  blogList: vi.fn(),
  blogDetail: vi.fn(),
  requireRole: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    gallery: { findMany: db.galleryList, count: db.galleryCount, findUnique: db.galleryDetail, update: db.galleryUpdate },
    reel: { findMany: db.reelList, count: db.reelCount, findUnique: db.reelDetail },
    liveBlog: { findMany: db.blogList, findFirst: db.blogDetail },
  },
}));
vi.mock("@/lib/auth-helpers", () => ({
  requireRole: db.requireRole,
  unauthorizedResponse: () => new Response(null, { status: 401 }),
  forbiddenResponse: () => new Response(null, { status: 403 }),
  notFoundResponse: () => new Response(null, { status: 404 }),
}));
vi.mock("@/lib/audit", () => ({ auditLog: vi.fn() }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ language: "ne" }) }));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));

import GallerySlugPage from "@/app/galleries/[slug]/page";
import { GET as listGalleries } from "@/app/api/v1/galleries/route";
import { GET as galleryById, PUT as updateGallery } from "@/app/api/v1/galleries/[id]/route";
import { GET as galleryBySlug } from "@/app/api/v1/galleries/slug/[slug]/route";
import { GET as listReels } from "@/app/api/v1/reels/route";
import { GET as reelById } from "@/app/api/v1/reels/[id]/route";
import { GET as reelBySlug } from "@/app/api/v1/reels/slug/[slug]/route";
import { GET as listBlogs } from "@/app/api/v1/live-blogs/route";
import { GET as blogBySlug } from "@/app/api/v1/live-blogs/[slug]/route";

function request(path: string) {
  return new NextRequest(`http://localhost/api/v1/${path}`);
}

describe("public demo media visibility", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.requireRole.mockResolvedValue({ error: "unauthorized" });
    db.galleryList.mockResolvedValue([]);
    db.galleryCount.mockResolvedValue(0);
    db.galleryDetail.mockResolvedValue(null);
    db.reelList.mockResolvedValue([]);
    db.reelCount.mockResolvedValue(0);
    db.reelDetail.mockResolvedValue(null);
    db.blogList.mockResolvedValue([]);
    db.blogDetail.mockResolvedValue(null);
  });

  it("filters the seeded reel from the list and both detail lookups", async () => {
    const where = {
      is_active: true,
      video_url: { notIn: expect.arrayContaining(["/videos/demo-reel.mp4"]) },
    };
    expect((await listReels(request("reels?includeInactive=true"))).status).toBe(200);
    expect(db.reelCount).toHaveBeenCalledWith({ where });

    const id = "sample";
    const slug = "everest-amazing-view";
    expect((await reelById(request("reels/sample"), { params: Promise.resolve({ id }) })).status).toBe(404);
    expect(db.reelDetail).toHaveBeenLastCalledWith({ where: { id, ...where } });
    expect((await reelBySlug(request("reels/slug/everest-amazing-view"), { params: Promise.resolve({ slug }) })).status).toBe(404);
    expect(db.reelDetail).toHaveBeenLastCalledWith({ where: { slug, ...where } });

    db.requireRole.mockResolvedValueOnce({ error: null });
    await listReels(request("reels?includeInactive=true"));
    expect(db.reelCount).toHaveBeenLastCalledWith({ where: {} });
  });

  it("hides the sample live blog from both list and direct requests", async () => {
    const slug = "demo-community-festival";
    const where = { status: { in: ["LIVE", "ENDED"] }, NOT: { slug } };
    expect((await listBlogs()).status).toBe(200);
    expect(db.blogList).toHaveBeenCalledWith(expect.objectContaining({ where }));
    expect((await blogBySlug(request(`live-blogs/${slug}`), { params: Promise.resolve({ slug }) })).status).toBe(404);
    expect(db.blogDetail).toHaveBeenCalledWith(expect.objectContaining({ where: { slug, ...where } }));
  });

  it("limits public galleries and uses the first real photo when the cover is a placeholder", async () => {
    const cover = "https://picsum.photos/seed/example/800/450";
    const photo = { id: "photo", url: "/images/editor-photo.webp" };
    db.galleryList.mockResolvedValueOnce([{ id: "real", cover_image: cover, images: [photo], _count: { images: 1 } }]);
    const result = await listGalleries(request("galleries"));
    const body = await result.json();
    expect(body.data.data).toEqual([{ id: "real", cover_image: photo.url, _count: { images: 1 } }]);
    expect(db.galleryCount).toHaveBeenCalledWith({ where: { is_active: true, OR: expect.any(Array) } });
    expect(db.galleryList.mock.calls[0][0].include.images.where).toMatchObject({ NOT: expect.any(Array) });

    expect((await galleryById(request("galleries/g1"), { params: Promise.resolve({ id: "g1" }) })).status).toBe(404);
    expect(db.galleryDetail.mock.calls[0][0].where).toMatchObject({ id: "g1", is_active: true, OR: expect.any(Array) });

    db.galleryDetail.mockResolvedValueOnce({ cover_image: cover, images: [photo] });
    const detail = await galleryBySlug(request("galleries/slug/real"), { params: Promise.resolve({ slug: "real" }) });
    expect((await detail.json()).data).toMatchObject({ cover_image: photo.url, images: [photo], _count: { images: 1 } });
  });

  it("lets only administrators load all gallery photos and atomically replaces photos on save", async () => {
    const params = { params: Promise.resolve({ id: "g1" }) };
    const readonly = await galleryById(request("galleries/g1?manage=true"), params);
    expect(readonly.status).toBe(401);
    expect(db.galleryDetail).not.toHaveBeenCalled();

    const gallery = { id: "g1", title: "Gallery", is_active: false, images: [] };
    db.requireRole.mockResolvedValue({ error: null, session: { user: { id: "admin" } } });
    db.galleryDetail.mockResolvedValue(gallery);
    expect((await galleryById(request("galleries/g1?manage=true"), params)).status).toBe(200);
    expect(db.galleryDetail).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "g1" } }));

    const update = (images: unknown[]) => updateGallery(new NextRequest("http://localhost/api/v1/galleries/g1", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ images }),
    }), params);
    expect((await update([{ url: "javascript:invalid" }])).status).toBe(400);
    expect(db.galleryUpdate).not.toHaveBeenCalled();

    const photo = { url: "/images/photo.webp", caption: "साँझ", caption_en: "Evening" };
    db.galleryUpdate.mockResolvedValue({ ...gallery, images: [photo] });
    expect((await update([photo])).status).toBe(200);
    expect(db.galleryUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "g1" },
      data: { images: { deleteMany: {}, create: [{ ...photo, sort_order: 0 }] } },
    }));
  });

  it("returns a server-side 404 for an unavailable gallery", async () => {
    const slug = "nepal-natural-beauty";

    await expect(GallerySlugPage({ params: Promise.resolve({ slug }) })).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
    expect(db.galleryDetail).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ slug, is_active: true }),
    }));
  });

  it("renders a published cover-only gallery without a client-side fetch", async () => {
    db.galleryDetail.mockResolvedValueOnce({
      id: "real",
      title: "Editor gallery",
      cover_image: "/images/editor-cover.webp",
      images: [],
    });

    const element = await GallerySlugPage({ params: Promise.resolve({ slug: "real" }) });
    const html = renderToStaticMarkup(element);

    expect(html).toContain("Editor gallery");
    expect(html).toContain("editor-cover.webp");
    expect(html).not.toContain("लोड हुँदैछ");
  });

  it("preserves editor-provided covers and the admin view of sample galleries", async () => {
    const cover = "/images/editor-cover.webp";
    db.galleryList.mockResolvedValueOnce([{ cover_image: cover, images: [], _count: { images: 0 } }]);
    const result = await listGalleries(request("galleries"));
    expect((await result.json()).data.data[0].cover_image).toBe(cover);

    db.requireRole.mockResolvedValueOnce({ error: null });
    db.galleryList.mockResolvedValueOnce([{ id: "g1", cover_image: "/images/placeholder-news.svg", _count: { images: 6 } }]);
    const all = await listGalleries(request("galleries?includeInactive=true"));
    expect((await all.json()).data.data[0]).toEqual({
      id: "g1", cover_image: "/images/placeholder-news.svg", _count: { images: 6 },
    });
    expect(db.galleryCount).toHaveBeenLastCalledWith({ where: {} });
  });
});
