export const editorialImageSizes = [25, 50, 75, 100] as const;
export const editorialImageAlignments = ["left", "center", "right"] as const;

export type EditorialImage = {
  src: string;
  alt: string;
  caption: string;
  align: (typeof editorialImageAlignments)[number];
  size: (typeof editorialImageSizes)[number];
  width?: number | null;
  height?: number | null;
};

export function isEditorialUrl(value: string, allowMail = false): boolean {
  if (!value || value.includes("\\") || [...value].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:" || (allowMail && url.protocol === "mailto:"))
      && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function cloudinaryMediaCors(src: string): "anonymous" | undefined {
  return src.startsWith("https://res.cloudinary.com/") ? "anonymous" : undefined;
}

export function editorialImageDimension(value: unknown): number | null {
  if (!/^\d{1,4}$/.test(String(value))) return null;
  const dimension = Number(value);
  return dimension >= 1 && dimension <= 8192 ? dimension : null;
}

export function isHomepageImage(src: string) {
  return isEditorialUrl(src) && (src.startsWith("/") || src.startsWith("https://res.cloudinary.com/"));
}
