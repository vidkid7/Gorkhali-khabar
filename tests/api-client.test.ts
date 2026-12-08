import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  createApiClient,
  resolveApiBaseUrl,
} from "@/lib/api/client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete process.env.NEXT_INTERNAL_URL;
  delete process.env.NEXT_PUBLIC_API_URL;
});

describe("API client", () => {
  it("uses a relative browser URL and includes credentials", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { site_name: "Gorkhali" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const client = createApiClient({ fetcher, baseUrl: "" });

    await expect(client.get<{ site_name: string }>("/api/v1/settings")).resolves.toEqual({
      site_name: "Gorkhali",
    });
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v1/settings",
      expect.objectContaining({ credentials: "same-origin", method: "GET" }),
    );
  });

  it("resolves the private server base URL without duplicate slashes", () => {
    expect(
      resolveApiBaseUrl({
        server: true,
        internalUrl: "http://web/",
        publicUrl: "https://public.example.test/",
      }),
    ).toBe("http://web");
    expect(
      resolveApiBaseUrl({
        server: false,
        internalUrl: "http://private/",
        publicUrl: "https://public.example.test/",
      }),
    ).toBe("https://public.example.test");
  });

  it("avoids loopback URLs on Vercel and uses the configured API or deployment URL", () => {
    expect(resolveApiBaseUrl({
      server: true,
      vercel: true,
      internalUrl: "http://127.0.0.1:3000",
      publicUrl: "https://api.example.test/",
      vercelUrl: "gorkhali-khabar.vercel.app",
    })).toBe("https://api.example.test");

    expect(resolveApiBaseUrl({
      server: true,
      vercel: true,
      internalUrl: "http://127.0.0.1:3000",
      vercelUrl: "gorkhali-khabar.vercel.app",
    })).toBe("https://gorkhali-khabar.vercel.app");
  });

  it("uses the public site alias instead of a protected Vercel deployment URL", () => {
    expect(resolveApiBaseUrl({
      server: true,
      vercel: true,
      siteUrl: "https://gorkhali-khabar.vercel.app/",
      vercelUrl: "gorkhali-khabar-protected-preview.vercel.app",
    })).toBe("https://gorkhali-khabar.vercel.app");
  });

  it.each([
    [400, "Validation failed", { email: ["Email is required"] }],
    [401, "Authentication required", undefined],
    [403, "Forbidden", undefined],
    [500, "Internal server error", undefined],
  ])("normalizes a %i API error", async (status, message, errors) => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: false, error: message, errors }), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const client = createApiClient({ fetcher, baseUrl: "" });

    const rejection = client.get("/api/v1/protected");
    await expect(rejection).rejects.toBeInstanceOf(ApiError);
    await expect(rejection).rejects.toMatchObject({ status, message, errors });
  });

  it("normalizes network failures without leaking the original error", async () => {
    const client = createApiClient({
      fetcher: vi.fn().mockRejectedValue(new Error("private upstream detail")),
      baseUrl: "",
    });

    await expect(client.get("/api/v1/status")).rejects.toMatchObject({
      status: 0,
      message: "Unable to reach the server.",
    });
  });

  it("serializes JSON but leaves FormData untouched", async () => {
    const fetcher = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ success: true, data: {} })),
      ),
    );
    const client = createApiClient({ fetcher, baseUrl: "" });

    await client.post("/api/v1/articles", { title: "Title" });
    const jsonInit = fetcher.mock.calls[0][1] as RequestInit;
    expect(jsonInit.body).toBe(JSON.stringify({ title: "Title" }));
    expect(new Headers(jsonInit.headers).get("Content-Type")).toBe("application/json");

    const form = new FormData();
    form.append("file", new Blob(["image"]), "image.png");
    await client.post("/api/v1/media", form);
    const formInit = fetcher.mock.calls[1][1] as RequestInit;
    expect(formInit.body).toBe(form);
    expect(new Headers(formInit.headers).has("Content-Type")).toBe(false);
  });

  it("returns undefined for an empty successful response", async () => {
    const client = createApiClient({
      fetcher: vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
      baseUrl: "",
    });

    await expect(client.delete("/api/v1/bookmarks/article-1")).resolves.toBeUndefined();
  });
});
