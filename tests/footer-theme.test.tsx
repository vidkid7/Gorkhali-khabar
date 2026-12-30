import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/layout/Footer";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href as string} {...props}>{children}</a>
  ),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAppAuth: () => ({ data: null }),
}));

vi.mock("@/contexts/LanguageContext", () => ({
  useLanguage: () => ({ language: "en", t: (key: string) => key }),
}));

vi.mock("@/contexts/SiteConfigContext", () => ({
  useSiteConfig: () => ({
    config: {
      site_name: { en: "Gorkhali Khabar", ne: "गोर्खाली खबर" },
      site_tagline: { en: "Truthful, balanced, and timely", ne: "सत्य, सन्तुलित र समयमै" },
      contact_address: { en: "", ne: "" },
      copyright_text: { en: "© {year} Gorkhali Khabar", ne: "© {year} गोर्खाली खबर" },
    },
  }),
}));

vi.mock("@/components/layout/navigation-data", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/components/layout/navigation-data")>(),
  getPublicNavItems: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/components/ads/AdSlot", () => ({ AdSlot: () => null }));
vi.mock("@/components/layout/BrandWordmark", () => ({ BrandWordmark: () => null }));

describe("Footer theme", () => {
  it("uses theme tokens for its surface and news alert section", () => {
    render(<Footer />);

    expect(screen.getByRole("contentinfo")).toHaveClass("bg-footer-bg", "text-footer-text");
    expect(screen.getByRole("region", { name: "News alerts" })).toHaveClass("bg-footer-bg");
    expect(screen.getByRole("link", { name: /^Contact$/ })).toHaveAttribute("href", "/contact");
    expect(screen.getByRole("link", { name: "Advertising" })).toHaveAttribute("href", "/contact?topic=advertising");
    expect(screen.getByRole("link", { name: "Share on Facebook" })).toHaveAttribute("href", expect.stringContaining("facebook.com/sharer/"));
    expect(screen.queryByText("Follow us")).toBeNull();
    expect(screen.getByText("गोर्खाली मिडिया एन.पी. प्रा. लि द्वारा सञ्चालित")).toBeVisible();
    expect(screen.getByText("सूचना तथा प्रसारण विभागा दर्ता नं. : १९१६/०७६-७७")).toBeVisible();
    expect(screen.getByText("प्रेस काउन्सिल सूचिकृत : १२७५/०७६-०७७")).toBeVisible();
    expect(screen.getByText("कम्पनी रजिष्टार दर्ता नं.: १४१७१४/०७२-०७३")).toBeVisible();
    expect(screen.getByText("Koteshwor, Kathmandu")).toBeVisible();
    expect(screen.getByText("01-4102603")).toHaveAttribute("href", "tel:014102603");
    expect(screen.getByText("gorkhalimedianp@gmail.com")).toHaveAttribute("href", "mailto:gorkhalimedianp@gmail.com");
    const topics = screen.getByRole("button", { name: "News topics" });
    expect(topics).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(topics);
    expect(topics).toHaveAttribute("aria-expanded", "true");
    expect(document.querySelector(".site-footer__main")).toHaveClass("bg-footer-bg");
  });
});
