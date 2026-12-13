import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Header } from "@/components/layout/Header";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href as string} {...props}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: () => null,
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAppAuth: () => ({ data: null, logout: vi.fn() }),
}));

vi.mock("@/contexts/LanguageContext", () => ({
  useLanguage: () => ({
    language: "en",
    setLanguage: vi.fn(),
    t: (key: string) => key,
  }),
  formatNepaliDate: () => "",
}));

vi.mock("@/contexts/ThemeContext", () => ({
  useTheme: () => ({ theme: "light", toggleTheme: vi.fn() }),
}));

vi.mock("@/contexts/SiteConfigContext", () => ({
  useSiteConfig: () => ({ config: { site_name: { en: "Gorkhali Khabar", ne: "गोर्खाली खबर" } } }),
}));

vi.mock("@/components/widgets/WeatherWidget", () => ({
  WeatherWidget: () => null,
}));

afterEach(() => vi.unstubAllGlobals());

describe("Header navigation", () => {
  it("renders navigation without a separate trending feed", () => {
    render(<Header />);

    expect(screen.getByRole("link", { name: "nav.home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.queryByText("Trending")).not.toBeInTheDocument();
  });
});
