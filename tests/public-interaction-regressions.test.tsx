import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  query: "",
  translate: (key: string) => key,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => new URLSearchParams(mocks.query ? { q: mocks.query } : {}),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) =>
    <a href={href} {...props}>{children}</a>,
}));

vi.mock("next/image", () => ({
  default: ({ alt }: React.ImgHTMLAttributes<HTMLImageElement>) => <span role="img" aria-label={alt} />,
}));

vi.mock("@/contexts/LanguageContext", () => ({
  useLanguage: () => ({ language: "en", t: mocks.translate }),
}));

vi.mock("@/contexts/AuthContext", () => ({ useAppAuth: () => ({ data: null }) }));
vi.mock("@/components/layout/Header", () => ({ Header: () => <div /> }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => <div /> }));
vi.mock("@/components/patro/PatroTabs", () => ({ PatroTabs: () => <div /> }));
vi.mock("@/components/ui/PublicPageHeader", () => ({
  PublicPageHeader: ({ title, actions }: { title: string; actions?: React.ReactNode }) => <header><h1>{title}</h1>{actions}</header>,
}));
vi.mock("@/components/ui/EditorialEmptyState", () => ({
  EditorialEmptyState: ({ title, description, action }: { title: string; description: string; action?: { label: string; href: string } }) => (
    <section><h2>{title}</h2><p>{description}</p>{action && <a href={action.href}>{action.label}</a>}</section>
  ),
}));
vi.mock("@/components/articles/ArticleCard", () => ({ ArticleCard: ({ title }: { title: string }) => <div>{title}</div> }));
vi.mock("@/components/ui/SkeletonLoader", () => ({ ArticleCardSkeleton: () => <div /> }));
vi.mock("@/components/sports/MatchCard", () => ({ MatchCard: ({ id }: { id: string }) => <div>{id}</div> }));

import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { GalleryImages } from "@/components/gallery/GalleryImages";
import { LightboxViewer } from "@/components/gallery/LightboxViewer";
import DateConverterPage from "@/app/patro/date-converter/page";
import SearchPage from "@/app/search/page";
import SportsPage from "@/app/sports/page";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

function response(data: unknown, ok = true, status = 200) {
  return { ok, status, json: async () => data };
}

function searchResult(title: string) {
  return {
    success: true,
    data: {
      data: [{
        id: title,
        title,
        slug: title.toLowerCase().replaceAll(" ", "-"),
        view_count: 0,
        category: { id: "category", name: "News", slug: "news", color: "#07579B" },
        author: { id: "author", name: "Reporter" },
      }],
      total: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    },
  };
}

describe("public interaction regressions", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.query = "";
    vi.unstubAllGlobals();
  });

  it("closes the mobile search overlay after Enter and popular-search navigation", () => {
    render(<MobileBottomNav />);
    fireEvent.click(screen.getByRole("button", { name: "nav.search" }));
    const input = screen.getByPlaceholderText("common.searchNews");
    fireEvent.change(input, { target: { value: "  local news  " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mocks.push).toHaveBeenCalledWith("/search?q=local%20news");
    expect(screen.queryByPlaceholderText("common.searchNews")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "nav.search" }));
    fireEvent.click(screen.getByRole("button", { name: "खेलकुद" }));
    expect(mocks.push).toHaveBeenLastCalledWith("/search?q=%E0%A4%96%E0%A5%87%E0%A4%B2%E0%A4%95%E0%A5%81%E0%A4%A6");
    expect(screen.queryByPlaceholderText("common.searchNews")).not.toBeInTheDocument();
  });

  it("exposes the lightbox as a dialog and traps focus only at its boundaries", () => {
    const original = document.createElement("button");
    document.body.appendChild(original);
    original.focus();
    const onClose = vi.fn();
    const { unmount } = render(<LightboxViewer images={[
      { id: "one", url: "/one.jpg", caption: "One" },
      { id: "two", url: "/two.jpg", caption: "Two" },
    ]} onClose={onClose} />);

    expect(screen.getByRole("dialog", { name: "Gallery image viewer" })).toHaveAttribute("aria-modal", "true");
    const close = screen.getByRole("button", { name: "Close" });
    screen.getByRole("button", { name: "Previous image" });
    const next = screen.getByRole("button", { name: "Next image" });
    expect(close).toHaveFocus();
    expect(fireEvent.keyDown(close, { key: "Tab" })).toBe(true);

    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(next).toHaveFocus();
    fireEvent.keyDown(next, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();

    unmount();
    expect(original).toHaveFocus();
    original.remove();
  });

  it("opens the selected gallery photo and closes the lightbox on Escape", () => {
    render(<GalleryImages images={[
      { id: "one", url: "/one.jpg", caption: "First photo" },
      { id: "two", url: "/two.jpg", caption: "Second photo" },
    ]} />);
    const photo = screen.getByRole("button", { name: /Second photo/ });

    photo.focus();
    fireEvent.click(photo);
    expect(screen.getByRole("dialog")).toHaveTextContent("2 / 2");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(photo).toHaveFocus();
  });

  it("limits AD days to the selected month and rejects impossible dates", () => {
    render(<DateConverterPage />);
    const [, , , year, month, day] = screen.getAllByRole("combobox");
    fireEvent.change(month, { target: { value: "2" } });
    expect(within(day).getAllByRole("option")).toHaveLength(28);
    fireEvent.change(year, { target: { value: "2028" } });
    expect(within(day).getAllByRole("option")).toHaveLength(29);

    fireEvent.change(year, { target: { value: "2025" } });
    fireEvent.change(day, { target: { value: "31" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Convert" })[1]);
    expect(screen.getByText("Invalid date")).toBeInTheDocument();
  });

  it("ignores stale search responses and clears state for a short query", async () => {
    const first = deferred<ReturnType<typeof response>>();
    const second = deferred<ReturnType<typeof response>>();
    const fetchMock = vi.fn((url: string) => url.includes("q=first") ? first.promise : second.promise);
    vi.stubGlobal("fetch", fetchMock);
    mocks.query = "first";
    const view = render(<SearchPage />);

    mocks.query = "second";
    view.rerender(<SearchPage />);
    second.resolve(response(searchResult("Second article")));
    expect(await screen.findByText("Second article")).toBeInTheDocument();
    first.resolve(response(searchResult("First article")));
    await waitFor(() => expect(screen.queryByText("First article")).not.toBeInTheDocument());

    mocks.query = "x";
    view.rerender(<SearchPage />);
    expect(screen.queryByText("Second article")).not.toBeInTheDocument();
    expect(screen.getByText("common.searchNews")).toBeInTheDocument();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({}, false, 503)));
    mocks.query = "again";
    view.rerender(<SearchPage />);
    expect(await screen.findByText("Search request failed (503). Please try again.")).toBeInTheDocument();
  });

  it("uses only the latest selected tournament response and surfaces fetch failures", async () => {
    const tournamentA = deferred<ReturnType<typeof response>>();
    const tournamentB = deferred<ReturnType<typeof response>>();
    const fetchMock = vi.fn((url: string) => {
      if (url.includes("tournaments")) {
        return Promise.resolve(response({ success: true, data: [
          { id: "a", name: "Cup A", slug: "cup-a", sport_type: "football" },
          { id: "b", name: "Cup B", slug: "cup-b", sport_type: "football" },
        ] }));
      }
      if (url.includes("tournament_id=a")) return tournamentA.promise;
      if (url.includes("tournament_id=b")) return tournamentB.promise;
      return Promise.resolve(response({ success: true, data: { data: [] } }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const view = render(<SportsPage />);

    fireEvent.click(await screen.findByRole("tab", { name: "Cup A" }));
    fireEvent.click(screen.getByRole("tab", { name: "Cup B" }));
    tournamentB.resolve(response({ success: true, data: { data: [{ id: "match-b", status: "LIVE" }] } }));
    expect(await screen.findByText("match-b")).toBeInTheDocument();
    tournamentA.resolve(response({ success: true, data: { data: [{ id: "match-a", status: "LIVE" }] } }));
    await waitFor(() => expect(screen.queryByText("match-a")).not.toBeInTheDocument());

    view.unmount();
    const failedFetch = vi.fn((url: string) => url.includes("tournaments")
      ? Promise.resolve(response({ success: true, data: [] }))
      : Promise.resolve(response({ success: false, error: "Database is unavailable" }, false, 503)));
    vi.stubGlobal("fetch", failedFetch);
    const { unmount } = render(<SportsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("503");
    expect(screen.getByRole("button", { name: "फेरि प्रयास गर्नुहोस्" })).toBeInTheDocument();
    unmount();
  });
});
