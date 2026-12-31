export function getYouTubeEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^(www|m)\./, "");
    const id = host === "youtu.be" ? parsed.pathname.slice(1)
      : host === "youtube.com" ? parsed.searchParams.get("v") || parsed.pathname.match(/^\/(?:shorts|embed)\/([\w-]+)/)?.[1]
      : null;
    return id && /^[\w-]{11}$/.test(id) ? "https://www.youtube.com/embed/" + id : null;
  } catch {
    return null;
  }
}

export function isFacebookReel(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && /^(?:(?:www|m)\.)?facebook\.com$|^fb\.watch$/.test(hostname);
  } catch {
    return false;
  }
}
