import { v2 as cloudinary } from "cloudinary";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";

// Storage provider types - extensible for future providers
export type StorageProviderType = "cloudinary" | "local";

export interface UploadResult {
  url: string;
  publicId?: string;
  resourceType?: "image" | "video" | "raw";
  width?: number;
  height?: number;
  format?: string;
}

export interface StorageProvider {
  upload(buffer: Buffer, filename: string, mimeType: string): Promise<UploadResult>;
  delete(url: string, publicId?: string, resourceType?: "image" | "video" | "raw"): Promise<void>;
  getPublicUrl(url: string): string;
}

type StorageEnvironment = Record<string, string | undefined>;

export function hasCloudinaryConfig(env: StorageEnvironment = process.env): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET
  );
}

export function resolveStorageProviderType(env: StorageEnvironment = process.env): StorageProviderType {
  const configured = env.STORAGE_PROVIDER?.trim().toLowerCase();
  if (configured === "cloudinary" || configured === "local") {
    return configured;
  }
  if (configured) throw new Error(`Unsupported storage provider: ${configured}. Use local or cloudinary.`);
  return hasCloudinaryConfig(env) ? "cloudinary" : "local";
}

export function getLocalUploadRoot(cwd = process.cwd()): string {
  return path.resolve(cwd, "public", "uploads");
}

export function resolveLocalUploadPath(filename: string, cwd = process.cwd()): string | null {
  if (!filename || filename === "." || filename === ".." || /[\\/]/.test(filename) || filename.includes("\0")) {
    return null;
  }

  const uploadRoot = getLocalUploadRoot(cwd);
  const filePath = path.resolve(uploadRoot, filename);
  if (!filePath.startsWith(`${uploadRoot}${path.sep}`)) return null;
  return filePath;
}

// ─── Cloudinary Provider ──────────────────────────────────

class CloudinaryProvider implements StorageProvider {
  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  async upload(buffer: Buffer, filename: string, mimeType: string): Promise<UploadResult> {
    const isVideo = mimeType.startsWith("video/");
    const folder = isVideo ? "gorkhali-khabar/videos" : "gorkhali-khabar/images";

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: isVideo ? "video" : "image",
          folder,
          public_id: filename.replace(/\.[^/.]+$/, ""),
          overwrite: false,
        },
        (error, result) => {
          if (error) return reject(error);
          if (!result) return reject(new Error("No result from Cloudinary"));
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            resourceType: result.resource_type as "image" | "video" | "raw",
            width: result.width,
            height: result.height,
            format: result.format,
          });
        }
      );
      uploadStream.end(buffer);
    });
  }

  async delete(_url: string, publicId?: string, resourceType: "image" | "video" | "raw" = "image"): Promise<void> {
    // Only delete assets whose public ID was saved with the app's media record.
    if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
  }

  getPublicUrl(url: string): string {
    return url; // Cloudinary URLs are already public
  }
}

// ─── Local Filesystem Provider ────────────────────────────

class LocalProvider implements StorageProvider {
  private uploadDir: string;

  constructor() {
    this.uploadDir = getLocalUploadRoot();
  }

  async upload(buffer: Buffer, filename: string): Promise<UploadResult> {
    await mkdir(this.uploadDir, { recursive: true });
    const filePath = resolveLocalUploadPath(filename);
    if (!filePath) throw new Error("Invalid upload filename");
    await writeFile(filePath, buffer);
    return { url: `/uploads/${filename}` };
  }

  async delete(url: string): Promise<void> {
    try {
      const filename = path.basename(url);
      const filePath = resolveLocalUploadPath(filename);
      if (!filePath) return;
      await unlink(filePath);
    } catch {
      // File may already be deleted
    }
  }

  getPublicUrl(url: string): string {
    return url;
  }
}

// ─── Factory ──────────────────────────────────────────────

let _storageInstance: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (_storageInstance) return _storageInstance;

  const provider = resolveStorageProviderType();

  switch (provider) {
    case "cloudinary":
      if (!hasCloudinaryConfig()) {
        throw new Error("STORAGE_PROVIDER=cloudinary requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.");
      }
      _storageInstance = new CloudinaryProvider();
      break;
    case "local":
    default:
      _storageInstance = new LocalProvider();
      break;
  }

  return _storageInstance;
}

// Reset singleton (useful for testing)
export function resetStorageProvider(): void {
  _storageInstance = null;
}
