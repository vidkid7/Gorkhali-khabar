import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt?: string; src: string }) => (
    <div role="img" aria-label={alt} data-testid="next-image" data-src={src} />
  ),
}));

import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

describe("ImageWithFallback", () => {
  it("uses the branded fallback for unconfigured remote hosts", () => {
    render(<ImageWithFallback src="https://example.invalid/audit.png" alt="Unsupported image" />);

    expect(screen.getByRole("img", { name: "Unsupported image" })).not.toHaveAttribute("data-src");
    expect(screen.queryByTestId("next-image")).not.toBeInTheDocument();
  });

  it("keeps configured Cloudinary images on next/image", () => {
    render(<ImageWithFallback src="https://res.cloudinary.com/demo/image/upload/sample.jpg" alt="Cloudinary image" width={80} height={80} />);

    expect(screen.getByTestId("next-image")).toHaveAttribute(
      "data-src",
      "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    );
  });

  it("keeps local image paths on next/image", () => {
    render(<ImageWithFallback src="/images/placeholder-news.svg" alt="Local image" width={80} height={80} />);

    expect(screen.getByTestId("next-image")).toHaveAttribute(
      "data-src",
      "/images/placeholder-news.svg",
    );
  });
});
