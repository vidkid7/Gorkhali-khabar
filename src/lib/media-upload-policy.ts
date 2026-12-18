const mimeFormats = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
  "video/webm": "webm",
} as const;

export function mediaUploadPolicy(mimeType: string) {
  if (!Object.prototype.hasOwnProperty.call(mimeFormats, mimeType)) return null;
  const format = mimeFormats[mimeType as keyof typeof mimeFormats];
  const video = mimeType.startsWith("video/");
  const maxMB = video ? 100 : 10;
  return {
    format,
    allowedFormats: format === "jpg" ? "jpg,jpeg" : format,
    resourceType: video ? "video" as const : "image" as const,
    maxMB,
    maxBytes: maxMB * 1024 * 1024,
  };
}
