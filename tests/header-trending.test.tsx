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
    t: (key: string) => key === "common.trending" ? "Trending" : key,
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

function jsonResponse(data: unknown) {
  return Promise.resolve({ json: async () => ({ success: true, data }) });
}

afterEach(() => vi.unstubAllGlobals());

describe("Header trending topics", () => {
  it("replaces the loading skeleton with an empty state when there are no articles", async () => {
    const fetchMock = vi.fn(() => jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    render(<Header />);

    expect(await screen.findByText("No trending stories")).toBeInTheDocument();
    expect(screen.getByText("Trending")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/articles?pageSize=8",
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("shows the empty state when loading trending articles fails", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network error"))));

    render(<Header />);

    expect(await screen.findByText("No trending stories")).toBeInTheDocument();
  });
});
