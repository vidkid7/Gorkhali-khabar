export function siteBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured && /^https?:\/\//i.test(configured)) {
    const base = configured.replace(/\/$/, "");
    return base === "https://gorkhali-khabar.vercel.app" ? "https://www.gorkhalikhabar.com" : base;
  }
  return "http://localhost:3000";
}

export function canonicalUrl(path: string): string {
  const base = siteBaseUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

export function articleShareUrl(path: string) {
  return canonicalUrl(path).replace("https://www.gorkhalikhabar.com/", "https://gorkhalikhabar.com/");
}

export function defaultOpenGraphImage(): string {
  return `${siteBaseUrl()}/icons/logo.png`;
}
