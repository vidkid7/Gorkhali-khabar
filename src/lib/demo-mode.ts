export const DEMO_SCHEMA = "gorkhali_demo";

export function isDemoMode(value: string | undefined, environment = process.env.NODE_ENV) {
  return environment !== "production" && value?.trim().toLowerCase() === "true";
}

export function isDemoDatabase(url: string | undefined) {
  try {
    return new URL(url ?? "").searchParams.get("schema") === DEMO_SCHEMA;
  } catch {
    return false;
  }
}

export function supabaseProjectRef(url: URL) {
  const direct = /^db\.([a-z0-9]+)\.supabase\.co$/.exec(url.hostname)?.[1];
  if (direct) return direct;
  if (!url.hostname.endsWith(".pooler.supabase.com") || (url.port && !["5432", "6543"].includes(url.port))) return null;
  return /\.([a-z0-9]+)$/.exec(decodeURIComponent(url.username))?.[1] ?? null;
}
