import { describe, expect, it } from "vitest";
import { GET } from "@/app/login/route";

describe("legacy login route", () => {
  it("redirects the legacy next parameter to the current auth page", async () => {
    const response = GET(new Request("https://example.test/login?next=%2Fadmin"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://example.test/auth/login?callbackUrl=%2Fadmin",
    );
  });

  it("does not forward an external callback URL", async () => {
    const response = GET(
      new Request("https://example.test/login?next=https%3A%2F%2Fevil.test%2F"),
    );

    expect(response.headers.get("location")).toBe("https://example.test/auth/login");
  });

  it("accepts a safe callbackUrl when supplied", async () => {
    const response = GET(
      new Request("https://example.test/login?callbackUrl=%2Fadmin%2Farticles"),
    );

    expect(response.headers.get("location")).toBe(
      "https://example.test/auth/login?callbackUrl=%2Fadmin%2Farticles",
    );
  });
});
