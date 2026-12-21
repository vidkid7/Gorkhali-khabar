import { adminPath } from "@/lib/admin-path";

export const replacementPaths = ["/about", "/services", "/faq", "/privacy-policy", "/terms-of-service", "/cookie-policy"] as const;

export function isPublicContentPath(path: string) {
  if (path.length > 255 || !/^\/(?:[\w\p{L}\p{M}%-]+(?:\/[\w\p{L}\p{M}%-]+)*)?$/u.test(path)) return false;
  let decoded: string;
  try { decoded = decodeURIComponent(path); } catch { return false; }
  if (!/^\/(?:[\w\p{L}\p{M}-]+(?:\/[\w\p{L}\p{M}-]+)*)?$/u.test(decoded)) return false;
  return !["/admin", adminPath(), "/api", "/auth", "/login", "/profile", "/uploads", "/_next"].some((base) => decoded === base || decoded.startsWith(`${base}/`));
}

export function normalizeContentPath(path: string) {
  return encodeURI(decodeURIComponent(path));
}

export function hasValidPlacement(path: string | null, placement: string | null) {
  if (!path || !placement) return path === null && placement === null;
  if (placement === "footer") return path === "/";
  if (placement === "replace") return replacementPaths.some((allowed) => allowed === path);
  return (placement === "before" || placement === "after") && isPublicContentPath(path);
}
