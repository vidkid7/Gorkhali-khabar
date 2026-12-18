import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { mediaUploadPolicy } from "@/lib/media-upload-policy";

export const uploadDetailsSchema = z.object({
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().min(1).max(80),
  size: z.number().int().positive(),
  altText: z.string().trim().max(2000).default(""),
});

const claimSchema = uploadDetailsSchema.extend({
  id: z.uuid(),
  userId: z.string().min(1),
  expires: z.number().int(),
});

type UploadClaim = z.infer<typeof claimSchema>;
type UploadDetails = z.infer<typeof uploadDetailsSchema>;

function getConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !/^[a-zA-Z0-9_-]+$/.test(cloudName) || !apiKey || !apiSecret) {
    throw new Error("Missing Cloudinary upload configuration");
  }
  return { cloudName, apiKey, apiSecret };
}

function signClaim(payload: string, secret: string) {
  return createHmac("sha256", secret).update("gorkhali:direct-media:v1:").update(payload).digest();
}

function uploadLocation(id: string, resourceType: "image" | "video") {
  return `gorkhali-khabar/${resourceType === "video" ? "videos" : "images"}/${id}`;
}

export function authorizeCloudinaryUpload(details: UploadDetails, userId: string) {
  const policy = mediaUploadPolicy(details.mimeType);
  if (!policy) throw new Error("Unsupported media type");

  const { cloudName, apiKey, apiSecret } = getConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const id = randomUUID();
  const fields = {
    allowed_formats: policy.allowedFormats,
    overwrite: "false",
    public_id: uploadLocation(id, policy.resourceType),
    timestamp: String(timestamp),
  };
  const claim: UploadClaim = { ...details, id, userId, expires: timestamp + 3600 };
  const payload = Buffer.from(JSON.stringify(claim)).toString("base64url");
  const token = `${payload}.${signClaim(payload, apiSecret).toString("base64url")}`;

  return {
    mode: "cloudinary" as const,
    url: `https://api.cloudinary.com/v1_1/${cloudName}/${policy.resourceType}/upload`,
    fields: { ...fields, api_key: apiKey, signature: cloudinary.utils.api_sign_request(fields, apiSecret) },
    token,
  };
}

export function readUploadClaim(token: string, userId: string): UploadClaim | null {
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const { apiSecret } = getConfig();
  const [payload, signature] = token.split(".");
  const expected = signClaim(payload, apiSecret);
  const supplied = Buffer.from(signature, "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  try {
    const result = claimSchema.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString("utf8")));
    if (!result.success || result.data.userId !== userId || result.data.expires <= Date.now() / 1000) {
      return null;
    }
    return result.data;
  } catch {
    return null;
  }
}

const assetSchema = z.object({
  public_id: z.string(),
  type: z.literal("upload"),
  resource_type: z.enum(["image", "video"]),
  secure_url: z.url().max(255),
  bytes: z.number().int().positive(),
  format: z.string(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export async function getCloudinaryUploadRecord(claim: UploadClaim) {
  const policy = mediaUploadPolicy(claim.mimeType);
  if (!policy) return null;
  const { cloudName, apiKey, apiSecret } = getConfig();
  const publicId = uploadLocation(claim.id, policy.resourceType);
  const resourcePath = publicId.split("/").map(encodeURIComponent).join("%2F");
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/resources/${policy.resourceType}/upload/${resourcePath}`;
  const response = await fetch(endpoint, {
    headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}` },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Cloudinary asset lookup failed");

  const asset = assetSchema.safeParse(await response.json());
  if (!asset.success) return null;
  const file = asset.data;
  const delivery = new URL(file.secure_url);
  if (
    file.public_id !== publicId || file.resource_type !== policy.resourceType ||
    !policy.allowedFormats.split(",").includes(file.format.toLowerCase()) ||
    file.bytes !== claim.size || file.bytes > policy.maxBytes ||
    delivery.protocol !== "https:" || delivery.hostname !== "res.cloudinary.com" ||
    !delivery.pathname.startsWith(`/${cloudName}/${policy.resourceType}/upload/`)
  ) return null;

  return {
    id: claim.id,
    filename: `${claim.id}.${policy.format}`,
    original_name: claim.name,
    mime_type: claim.mimeType,
    size: file.bytes,
    url: file.secure_url,
    alt_text: claim.altText || null,
    uploaded_by: claim.userId,
    width: file.width ?? null,
    height: file.height ?? null,
    variants: { cloudinary_public_id: publicId, cloudinary_resource_type: policy.resourceType },
  };
}
