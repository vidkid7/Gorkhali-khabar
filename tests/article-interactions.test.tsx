import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  push: vi.fn(),
  authStatus: "authenticated",
  session: {
    user: { id: "user-1", name: "Reader", email: "reader@example.com", image: null, role: "READER", email_verified: "2026-01-01", session_version: 0 },
  } as { user: { id: string; name: string; email: string; image: null; role: string; email_verified: string | null; session_version: number } } | null,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock("@/contexts/LanguageContext", () => ({
  useLanguage: () => ({ language: "en", t: (key: string) => key }),
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAppAuth: () => ({ status: mocks.authStatus, data: mocks.session }),
}));
vi.mock("@/contexts/SiteConfigContext", () => ({ useSiteConfig: () => ({ config: { features_comments: true } }) }));
vi.mock("@/components/ads/AdSlot", () => ({ AdSlot: () => null }));
vi.mock("@/lib/api/client", () => ({
  apiClient: { get: mocks.get, post: mocks.post },
  ApiError: class ApiError extends Error { status = 500; },
}));

import { ArticleActions } from "@/components/articles/ArticleActions";
import { ArticleContent } from "@/components/articles/ArticleContent";
import { CommentsSection } from "@/components/articles/CommentsSection";

describe("article interactions", () => {
  beforeEach(() => {
    mocks.get.mockReset();
    mocks.post.mockReset();
    mocks.push.mockReset();
    mocks.authStatus = "authenticated";
    mocks.session = { user: { id: "user-1", name: "Reader", email: "reader@example.com", image: null, role: "READER", email_verified: "2026-01-01", session_version: 0 } };
    vi.unstubAllGlobals();
  });

  it("submits article views with a JSON body", async () => {
    mocks.authStatus = "unauthenticated";
    mocks.get.mockResolvedValue({ data: [], total: 0, page: 1, pageSize: 20, totalPages: 1 });
    mocks.post.mockResolvedValue({});
    render(<ArticleContent
      articleId="article-1"
      title="Article"
      content="<p>Article body.</p>"
      category={{ name: "News", slug: "news", color: "#b71c1c" }}
      author={{ name: "Reporter" }}
      tags={[]}
      view_count={0}
      canonicalShareUrl="https://example.test/articles/article"
    />);
    await waitFor(() => expect(mocks.post).toHaveBeenCalledWith("/api/v1/articles/article-1/view", {}));
  });

  it("places MGID around short articles without splitting a nested quote", () => {
    mocks.authStatus = "unauthenticated";
    mocks.post.mockResolvedValue({});
    const queue: string[][] = [];
    vi.stubGlobal("_mgq", queue);
    const { container } = render(<ArticleContent
      articleId="article-2"
      title="Article"
      content="<p>First.</p><blockquote><p>Quote.</p></blockquote><p>Last.</p>"
      category={{ name: "News", slug: "news", color: "#b71c1c" }}
      author={{ name: "Reporter" }}
      tags={[]}
      view_count={0}
      canonicalShareUrl="https://example.test/articles/article"
    />);
    const order = Array.from(container.querySelectorAll<HTMLElement>("[data-widget-id], h1, .prose-news"))
      .map(el => el.dataset.widgetId ?? el.textContent);
    expect(order).toEqual(["2191730", "Article", "First.", "2191764", "Quote.Last.", "2191757"]);
    expect(container.querySelector('[data-widget-id="2191730"]')).toHaveStyle({ minHeight: "300px" });
    expect(queue).toEqual([["_mgc.load"], ["_mgc.load"], ["_mgc.load"]]);
  });

  it("loads saved state and posts the bookmark API's snake-case field", async () => {
    mocks.get.mockResolvedValue({ bookmarked: false, data: [], total: 0, totalPages: 1 });
    mocks.post.mockResolvedValue({});
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ success: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ArticleActions articleId="article-1" title="Article" url="https://example.test/articles/article" />);

    const bookmark = await screen.findByRole("button", { name: "common.bookmarks" });
    fireEvent.click(bookmark);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const createRequest = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(createRequest[0]).toBe("/api/v1/bookmarks");
    expect(JSON.parse(String(createRequest[1].body))).toEqual({ article_id: "article-1" });
  });

  it("keeps icon-only print separate from the recorded article share count", async () => {
    mocks.authStatus = "unauthenticated";
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ share_clicks: 1 }) });
    vi.stubGlobal("fetch", request);
    vi.stubGlobal("print", vi.fn());
    const actions = (count: number) => <ArticleActions articleId="test" shareClicks={count} title="News" url="https://example.test/p/1" />;
    const { rerender } = render(actions(0));
    const print = screen.getByRole("button", { name: "common.print" });
    expect(print.textContent).toBe("");
    expect(screen.getByRole("button", { name: "common.bookmarks" }).textContent).toBe("");
    fireEvent.click(print);
    expect(window.print).toHaveBeenCalledOnce();
    expect(request).not.toHaveBeenCalled();
    expect(screen.getByText("Share clicks")).toHaveTextContent("0 Share clicks");
    const link = screen.getByRole("link", { name: "Share on Facebook" });
    link.addEventListener("click", event => event.preventDefault());
    fireEvent.click(link);
    await waitFor(() => expect(screen.getByText("Share clicks")).toHaveTextContent("1 Share clicks"));
    expect(request).toHaveBeenCalledWith("/api/v1/articles/test/share-click", expect.objectContaining({ method: "POST" }));
    rerender(actions(3));
    expect(screen.getByText("Share clicks")).toHaveTextContent("3 Share clicks");
  });

  it("shares the canonical URL with each network and copies the same address", async () => {
    mocks.authStatus = "unauthenticated";
    const url = "https://example.test/articles/नयाँ";
    const writeText = vi.fn().mockResolvedValue(undefined);
    const clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      render(<ArticleActions articleId="test" title="गाउँ & city" url={url} />);
      for (const platform of ["Facebook", "X", "WhatsApp", "LinkedIn"]) {
        const anchor = screen.getByRole("link", { name: `Share on ${platform}` });
        expect(anchor).toHaveAttribute("rel", "noopener noreferrer");
        expect(decodeURIComponent(anchor.getAttribute("href") ?? "")).toContain(url);
      }
      fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
      expect(await screen.findByText("Link copied")).toBeInTheDocument();
      expect(writeText).toHaveBeenCalledWith(url);
    } finally {
      if (clipboard) Object.defineProperty(navigator, "clipboard", clipboard);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("hands the current link to native sharing and offers Messenger paste on desktop", async () => {
    const url = "https://example.test/p/105";
    const share = vi.fn().mockResolvedValue(undefined);
    const original = Object.getOwnPropertyDescriptor(navigator, "share");
    try {
      Object.defineProperty(navigator, "share", { configurable: true, value: share });
      render(<ArticleActions articleId="test" title="News" url={url} />);
      fireEvent.click(screen.getByRole("button", { name: "More sharing options" }));
      expect(share).toHaveBeenCalledWith({ title: "News", url });
      Reflect.deleteProperty(navigator, "share");
      fireEvent.click(screen.getByRole("button", { name: "Share on Messenger" }));
      expect(await screen.findByRole("link", { name: /Open Messenger/ })).toHaveAttribute("href", "https://www.facebook.com/messages/new/");
      expect(await screen.findByLabelText("Article link")).toHaveValue(url);
    } finally {
      if (original) Object.defineProperty(navigator, "share", original);
      else Reflect.deleteProperty(navigator, "share");
    }
  });

  it("loads comments and shows the moderation notice after submission", async () => {
    mocks.get.mockResolvedValue({ data: [], total: 0, page: 1, pageSize: 20, totalPages: 1 });
    mocks.post.mockResolvedValue({ id: "pending-comment" });
    render(<CommentsSection articleId="article-1" />);

    expect(await screen.findByText("No approved comments yet.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("article.writeComment"), { target: { value: "A useful comment" } });
    fireEvent.click(screen.getByRole("button", { name: "article.submitComment" }));

    await waitFor(() => expect(mocks.post).toHaveBeenCalledWith("/api/v1/comments", {
      article_id: "article-1",
      content: "A useful comment",
    }));
    expect(await screen.findByRole("status")).toHaveTextContent("Your comment is submitted and will appear after review.");
  });

  it("requires login before submitting a comment", async () => {
    mocks.authStatus = "unauthenticated";
    mocks.session = null;
    mocks.get.mockResolvedValue({ data: [], total: 0, page: 1, pageSize: 20, totalPages: 1 });
    render(<CommentsSection articleId="article-1" />);
    fireEvent.change(screen.getByLabelText("article.writeComment"), { target: { value: "A comment" } });
    fireEvent.click(screen.getByRole("button", { name: "article.submitComment" }));
    expect(await screen.findByRole("link", { name: "sign in" })).toHaveAttribute("href", "/auth/login?callbackUrl=%2F%23comments");
    expect(mocks.push).toHaveBeenCalledWith("/auth/login?callbackUrl=%2F%23comments");
    expect(mocks.post).not.toHaveBeenCalled();
  });
});
