import type { NextConfig } from "next";

const workspaceRoot = process.cwd();

const nextConfig: NextConfig = {
  experimental: {
    webpackBuildWorker: false,
  },
  // Explicitly pin Turbopack's workspace root to this project so module
  // resolution doesn't follow sibling lockfiles in the parent directory.
  turbopack: {
    root: workspaceRoot,
  },
  images: {
    remotePatterns: [
      // Cloudinary
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      // Placeholder images (seed data)
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: "https",
        hostname: "fastly.picsum.photos",
      },
      // AWS S3 (future use - uncomment and configure)
      // {
      //   protocol: "https",
      //   hostname: "*.s3.*.amazonaws.com",
      // },
      // Azure Blob Storage (future use - uncomment and configure)
      // {
      //   protocol: "https",
      //   hostname: "*.blob.core.windows.net",
      // },
    ],
  },
  async rewrites() {
    if (process.env.API_ONLY === "true") return [];

    const backendUrl = process.env.RENDER_API_ORIGIN?.trim();
    if (!backendUrl) return [];

    let backendOrigin: string;
    try {
      const parsed = new URL(backendUrl);
      const local = ["localhost", "127.0.0.1"].includes(parsed.hostname);
      if (
        (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) ||
        parsed.pathname !== "/" ||
        parsed.search ||
        parsed.hash
      ) {
        throw new Error();
      }
      backendOrigin = parsed.origin;
    } catch {
      throw new Error("RENDER_API_ORIGIN must be an HTTPS origin (HTTP is allowed only for localhost).");
    }

    // Resolve local dynamic routes before sending unmatched requests to Render.
    return {
      fallback: [{ source: "/api/:path*", destination: `${backendOrigin}/api/:path*` }],
    };
  },
};

export default nextConfig;
