import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST, PUT } from "@/app/api/v1/media/upload/route";
import { uploadMediaFile } from "@/lib/upload-media-client";

const mocks = vi.hoisted(() => ({
  requireRole: vi.fn(),
  findUnique: vi.fn(),
  createMedia: vi.fn(),
  createAudit: vi.fn(),
}));

vi.mock("@/lib/auth-helpers", () => ({
  requireRole: mocks.requireRole,
  unauthorizedResponse: () => new Response(null, { status: 401 }),
  forbiddenResponse: () => new Response(null, { status: 403 }),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    mediaFile: { findUnique: mocks.findUnique },
    $transaction: (run: (tx: object) => Promise<unknown>) =>
      run({ mediaFile: { create: mocks.createMedia }, auditLog: { create: mocks.createAudit } }),
  },
}));

const uploader = "staff-fixture";
const apiRoute = "/api/v1/media/upload";
const image = { mimeType: "image/png", format: "png", resourceType: "image" };
const video = { mimeType: "video/mp4", format: "mp4", resourceType: "video" };

function request(method: "POST" | "PUT", body: object) {
  return new Request(`http://localhost${apiRoute}`, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

function staff(id = uploader) {
  mocks.requireRole.mockResolvedValue({ error: null, session: { user: { id, role: "ADMIN" } } });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("STORAGE_PROVIDER", "cloudinary");
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "upload-test");
  vi.stubEnv("CLOUDINARY_API_KEY", "fake-test-key");
  vi.stubEnv("CLOUDINARY_API_SECRET", "fake-test-secret");
  staff();
  mocks.findUnique.mockResolvedValue(null);
  mocks.createMedia.mockImplementation(async ({ data }) => data);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("direct media uploads", () => {
  it.each([image, video])("sends a large $resourceType only to the provider and saves verified metadata", async (type) => {
    const file = new File([new Uint8Array(6 * 1024 * 1024)], `test.${type.format}`, { type: type.mimeType });
    let providerSends = 0;
    let signedId = "";
    let browserBodyWasJson = 0;

    const deliveryUrl = () => `https://res.cloudinary.com/upload-test/${type.resourceType}/upload/v2/${signedId}.${type.format}`;
    vi.stubGlobal("fetch", vi.fn(async (input: string, init?: RequestInit) => {
      if (input === apiRoute) {
        expect(typeof init?.body).toBe("string");
        expect(String(init?.body).length).toBeLessThan(4000);
        browserBodyWasJson++;
        const req = new Request(`http://localhost${input}`, init);
        if (init?.method === "PUT") return PUT(req);
        const signed = await POST(req);
        expect(JSON.stringify(await signed.clone().json())).not.toContain("fake-test-secret");
        return signed;
      }
      if (input === `https://api.cloudinary.com/v1_1/upload-test/${type.resourceType}/upload`) {
        const form = init?.body as FormData;
        expect(form.get("file")).toBe(file);
        expect(form.get("signature")).toEqual(expect.stringMatching(/^[a-f0-9]+$/));
        expect(form.get("allowed_formats")).toBe(type.format);
        expect(init?.credentials).toBe("omit");
        signedId = String(form.get("public_id"));
        providerSends++;
        return Response.json({ secure_url: "https://untrusted.example/do-not-save" });
      }
      expect(input).toBe(`https://api.cloudinary.com/v1_1/upload-test/resources/${type.resourceType}/upload/${encodeURIComponent(signedId)}`);
      return Response.json({
        public_id: signedId,
        resource_type: type.resourceType,
        type: "upload",
        bytes: file.size,
        format: type.format,
        secure_url: deliveryUrl(),
      });
    }));

    expect((await uploadMediaFile(file, "Test asset")).url).toBe(deliveryUrl());
    expect(browserBodyWasJson).toBe(2);
    expect(providerSends).toBe(1);
    expect(mocks.createMedia).toHaveBeenCalledWith({ data: expect.objectContaining({
      uploaded_by: uploader, size: file.size, mime_type: type.mimeType, url: deliveryUrl(),
      alt_text: "Test asset", variants: {
        cloudinary_public_id: signedId, cloudinary_resource_type: type.resourceType,
      },
    }) });
    expect(mocks.createAudit).toHaveBeenCalledOnce();
  });

  it("requires staff for both signing and confirmation", async () => {
    mocks.requireRole.mockResolvedValueOnce({ error: "unauthorized", session: null })
      .mockResolvedValueOnce({ error: "forbidden", session: null });
    expect((await POST(request("POST", {}))).status).toBe(401);
    expect((await PUT(request("PUT", {}))).status).toBe(403);
  });

  it("rejects oversized or unsupported files before signing", async () => {
    expect((await POST(request("POST", { name: "test.png", mimeType: image.mimeType, size: 12 * 1024 * 1024 }))).status).toBe(413);
    expect((await POST(request("POST", { name: "test.svg", mimeType: "image/svg+xml", size: 100 }))).status).toBe(415);
  });

  it("rejects cross-user and altered upload confirmations", async () => {
    const grant = await (await POST(request("POST", { name: "test.png", mimeType: image.mimeType, size: 9 }))).json();
    const [payload, signature] = grant.data.token.split(".");
    expect((await PUT(request("PUT", { token: `${payload}.${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}` }))).status).toBe(403);
    staff("different-staff");
    expect((await PUT(request("PUT", { token: grant.data.token }))).status).toBe(403);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a provider response whose media properties do not match the signed request", async () => {
    const grant = await (await POST(request("POST", { name: "test.mp4", mimeType: video.mimeType, size: 9 }))).json();
    const id = grant.data.fields.public_id;
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
      public_id: id, resource_type: "video", type: "upload", format: "mp4", bytes: 90,
      secure_url: `https://res.cloudinary.com/upload-test/video/upload/${id}.mp4`,
    })));
    expect((await PUT(request("PUT", { token: grant.data.token }))).status).toBe(409);
    expect(mocks.createMedia).not.toHaveBeenCalled();
  });

  it("returns the already registered record when completion is retried", async () => {
    const grant = await (await POST(request("POST", { name: "test.png", mimeType: image.mimeType, size: 9 }))).json();
    mocks.findUnique.mockResolvedValue({ id: "registered", url: "/fixture.png", uploaded_by: uploader });
    const result = await PUT(request("PUT", { token: grant.data.token }));
    expect(result.status).toBe(200);
    expect((await result.json()).data.url).toBe("/fixture.png");
    expect(mocks.createMedia).not.toHaveBeenCalled();
  });

  it("retains the local multipart path for local storage development", async () => {
    vi.stubEnv("STORAGE_PROVIDER", "local");
    const file = new File(["abc"], "test.png", { type: image.mimeType });
    const transport = vi.fn(async (input: string, init?: RequestInit) => {
      if (input === apiRoute) return POST(new Request(`http://localhost${input}`, init));
      expect(input).toBe("/api/v1/media");
      expect((init?.body as FormData).get("file")).toBe(file);
      return Response.json({ success: true, data: { url: "/uploads/test.png" } });
    });
    vi.stubGlobal("fetch", transport);
    expect(await uploadMediaFile(file)).toEqual({ url: "/uploads/test.png" });
    expect(transport).toHaveBeenCalledTimes(2);
  });
});
