import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";

const getRewrites = nextConfig.rewrites as () => Promise<
  Array<{ source: string; destination: string }>
>;

describe("Vercel to Render API routing", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("keeps local API routes when no Render origin is configured", async () => {
    vi.stubEnv("API_ONLY", "false");
    vi.stubEnv("RENDER_API_ORIGIN", "");

    await expect(getRewrites()).resolves.toEqual([]);
  });

  it("proxies API requests to the configured Render service", async () => {
    vi.stubEnv("API_ONLY", "false");
    vi.stubEnv("RENDER_API_ORIGIN", "https://gorkhali-khabar-api.onrender.com/");

    await expect(getRewrites()).resolves.toEqual([
      {
        source: "/api/:path*",
        destination: "https://gorkhali-khabar-api.onrender.com/api/:path*",
      },
    ]);
  });

  it("does not configure a proxy on the Render API service itself", async () => {
    vi.stubEnv("API_ONLY", "true");
    vi.stubEnv("RENDER_API_ORIGIN", "https://gorkhali-khabar-api.onrender.com");

    await expect(getRewrites()).resolves.toEqual([]);
  });

  it("rejects non-local HTTP backend origins", async () => {
    vi.stubEnv("API_ONLY", "false");
    vi.stubEnv("RENDER_API_ORIGIN", "http://api.example.com");

    await expect(getRewrites()).rejects.toThrow("RENDER_API_ORIGIN must be an HTTPS origin");
  });
});
