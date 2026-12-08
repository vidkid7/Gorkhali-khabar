import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProfilePage from "@/app/profile/page";
import RegisterPage from "@/app/auth/register/page";
import { apiClient } from "@/lib/api/client";

const mocks = vi.hoisted(() => ({
  router: { replace: vi.fn(), push: vi.fn(), refresh: vi.fn() },
  useAppAuth: vi.fn(),
  useLanguage: vi.fn(),
  useTheme: vi.fn(),
  useSiteConfig: vi.fn(),
  registerPost: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => mocks.router,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href as string} {...props}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({ default: () => null }));

vi.mock("@/contexts/AuthContext", () => ({ useAppAuth: mocks.useAppAuth }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: mocks.useLanguage }));
vi.mock("@/contexts/ThemeContext", () => ({ useTheme: mocks.useTheme }));
vi.mock("@/contexts/SiteConfigContext", () => ({ useSiteConfig: mocks.useSiteConfig }));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));
vi.mock("@/components/ui/PublicPageHeader", () => ({ PublicPageHeader: () => null }));
vi.mock("@/components/ui/SkeletonLoader", () => ({ ArticleCardSkeleton: () => null }));
vi.mock("@/components/articles/ArticleCard", () => ({
  ArticleCard: ({ title }: { title: string }) => <article>{title}</article>,
}));
vi.mock("@/lib/api/client", () => ({
  ApiError: class ApiError extends Error {},
  apiClient: { post: mocks.registerPost },
}));

const bookmarkResponse = {
  success: true,
  data: {
    data: [{
      id: "bookmark-1",
      article_id: "article-1",
      article: {
        id: "article-1",
        title: "Saved story",
        slug: "saved-story",
        category: { id: "category-1", name: "News", slug: "news", color: "#c62828" },
        author: { id: "author-1", name: "Editor" },
      },
    }],
  },
};

describe("profile and registration flows", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useLanguage.mockReturnValue({
      language: "en",
      t: (key: string) => key,
      setLanguage: vi.fn(),
    });
    mocks.useTheme.mockReturnValue({ theme: "light", toggleTheme: vi.fn() });
    mocks.useSiteConfig.mockReturnValue({
      config: { site_name: { en: "Gorkhali Khabar", ne: "गोर्खाली खबर" }, site_logo: null },
    });
  });

  it("preserves the profile destination when redirecting an unauthenticated reader", async () => {
    mocks.useAppAuth.mockReturnValue({ data: null, status: "unauthenticated" });

    render(<ProfilePage />);

    await waitFor(() => {
      expect(mocks.router.replace).toHaveBeenCalledWith("/auth/login?callbackUrl=%2Fprofile");
    });
  });

  it("shows a visible error when bookmarks fail to load", async () => {
    mocks.useAppAuth.mockReturnValue({
      data: { user: { id: "user-1", name: "Reader", email: "reader@example.test", image: null } },
      status: "authenticated",
    });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));

    render(<ProfilePage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load bookmarks");
  });

  it("shows a visible error when bookmark removal fails", async () => {
    mocks.useAppAuth.mockReturnValue({
      data: { user: { id: "user-1", name: "Reader", email: "reader@example.test", image: null } },
      status: "authenticated",
    });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 200, ok: true, json: async () => bookmarkResponse })
      .mockRejectedValueOnce(new Error("Offline"));
    vi.stubGlobal("fetch", fetchMock);

    render(<ProfilePage />);
    await screen.findByText("Saved story");
    fireEvent.click(screen.getByRole("button", { name: "common.delete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not remove bookmark");
  });

  it("explains that registration passwords must match", () => {
    render(<RegisterPage />);
    fireEvent.change(screen.getByLabelText("auth.name"), { target: { value: "Reader" } });
    fireEvent.change(screen.getByLabelText("auth.email"), { target: { value: "reader@example.test" } });
    fireEvent.change(screen.getByLabelText("auth.password"), { target: { value: "Password123" } });
    fireEvent.change(screen.getByLabelText("auth.confirmPassword"), { target: { value: "Different123" } });
    fireEvent.click(screen.getByRole("button", { name: "common.readerRegister" }));

    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });
});
