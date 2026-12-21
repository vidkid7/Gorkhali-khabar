import { afterEach, expect, it, vi } from "vitest";
import { getStorageProvider, resetStorageProvider } from "@/lib/storage";

const { destroy } = vi.hoisted(() => ({ destroy: vi.fn() }));
vi.mock("cloudinary", () => ({ v2: { config: vi.fn(), uploader: { destroy } } }));

afterEach(() => {
  resetStorageProvider();
  vi.unstubAllEnvs();
  destroy.mockReset();
});

it.each(["image", "video"] as const)("invalidates the CDN when deleting a Cloudinary %s", async (resourceType) => {
  vi.stubEnv("STORAGE_PROVIDER", "cloudinary");
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "test");
  vi.stubEnv("CLOUDINARY_API_KEY", "test");
  vi.stubEnv("CLOUDINARY_API_SECRET", "test");
  destroy.mockResolvedValue({ result: "ok" });

  await getStorageProvider().delete("https://example.test/asset", "test/asset", resourceType);

  expect(destroy).toHaveBeenCalledWith("test/asset", { resource_type: resourceType, invalidate: true });
});
