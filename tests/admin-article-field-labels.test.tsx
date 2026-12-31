import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import NewArticlePage from "@/app/admin/articles/new/page";
import { EditArticleForm } from "@/app/admin/articles/[id]/EditArticleForm";

const routerMocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerMocks.push, refresh: vi.fn(), replace: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href as string} {...props}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: "img",
}));

afterEach(() => {
  vi.unstubAllGlobals();
  routerMocks.push.mockReset();
});

describe("admin article form labels", () => {
  it("associates labels with fields on the create form", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      success: true,
      data: [{ id: "category-1", name: "समाचार" }],
    }), { status: 200, headers: { "Content-Type": "application/json" } })));

    window.history.replaceState(null, "", "/admin/articles/new?category=category-1");
    render(<NewArticlePage />);
    await screen.findByRole("option", { name: "समाचार" });
    expect(screen.getByLabelText("Category")).toHaveValue("category-1");
    window.history.replaceState(null, "", "/");

    expect(await screen.findByLabelText("Title (Nepali)")).toBeInTheDocument();
    expect(screen.getByLabelText("Title (English)")).toBeInTheDocument();
    expect(screen.getByLabelText("Slug")).toBeInTheDocument();
    expect(screen.getByLabelText("Excerpt")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Content (Nepali)" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Content (English)" })).toBeInTheDocument();
    expect(screen.getByLabelText("AI Summary")).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toBeInTheDocument();
    expect(screen.getByLabelText("Category")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Tags" })).toBeInTheDocument();
    expect(screen.getByLabelText("Featured Image")).toBeInTheDocument();
    const homepage = screen.getByLabelText("Show in homepage");
    expect(homepage).not.toBeChecked();
    expect(screen.getByLabelText("First")).toBeDisabled();
    fireEvent.click(homepage);
    fireEvent.click(screen.getByLabelText("First"));
    expect(screen.getByLabelText("First")).toBeChecked();
    fireEvent.click(homepage);
    expect(screen.getByLabelText("No pin")).toBeChecked();
    expect(screen.getByLabelText(/Single/)).toBeChecked();
    fireEvent.click(screen.getByLabelText(/Both/));
    expect(screen.getByLabelText(/Second image/)).toBeRequired();
    expect(screen.getByRole("button", { name: "Choose second image" })).toBeVisible();
    fireEvent.click(screen.getByLabelText(/Single/));
    expect(screen.queryByLabelText(/Second image/)).toBeNull();
  });

  it("associates labels with fields on the edit form", () => {
    render(
      <EditArticleForm
        article={{
          id: "article-1",
          title: "समाचार शीर्षक",
          title_en: "News headline",
          slug: "news-headline",
          excerpt: "सारांश",
          excerpt_en: "Summary",
          content: "समाचार सामग्री",
          content_en: "News content",
          show_on_homepage: true,
          featured_image: "/first.jpg",
          homepage_second_image: "/second.jpg",
          ai_summary: null,
          status: "DRAFT",
          is_featured: false,
          view_count: 0,
          comment_count: 0,
          published_at: null,
          created_at: new Date("2026-12-01T00:00:00.000Z"),
          updated_at: new Date("2026-12-01T00:00:00.000Z"),
          category: { id: "category-1", name: "समाचार" },
          author: { id: "author-1", name: "Reporter" },
          tags: [],
        }}
        categories={[{ id: "category-1", name: "समाचार" }]}
        tags={[]}
      />,
    );

    expect(screen.getByLabelText("Show in homepage")).toBeChecked();
    expect(screen.getByLabelText(/Both/)).toBeChecked();
    expect(screen.getByLabelText(/Second image/)).toHaveValue("/second.jpg");
    expect(screen.getByLabelText("शीर्षक (नेपाली) *")).toBeInTheDocument();
    expect(screen.getByLabelText("Title (English)")).toBeInTheDocument();
    expect(screen.getByLabelText("Slug")).toBeInTheDocument();
    expect(screen.getByLabelText("सारांश (नेपाली)")).toBeInTheDocument();
    expect(screen.getByLabelText("Excerpt (English)")).toBeInTheDocument();
    expect(screen.getByLabelText("सामग्री (नेपाली) *")).toBeInTheDocument();
    expect(screen.getByLabelText("Content (English)")).toBeInTheDocument();
    expect(screen.getByLabelText("AI सारांश")).toBeInTheDocument();
    expect(screen.getByLabelText("स्थिति")).toBeInTheDocument();
    expect(screen.getByLabelText("वर्ग *")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "ट्यागहरू" })).toBeInTheDocument();
    expect(screen.getByLabelText("मुख्य फोटो URL")).toBeInTheDocument();
  });

  it("does not show the admin-only delete action by default", () => {
    render(
      <EditArticleForm
        article={{
          id: "article-1",
          title: "समाचार शीर्षक",
          title_en: "News headline",
          slug: "news-headline",
          excerpt: "सारांश",
          excerpt_en: "Summary",
          content: "समाचार सामग्री",
          content_en: "News content",
          featured_image: null,
          ai_summary: null,
          status: "DRAFT",
          is_featured: false,
          view_count: 0,
          comment_count: 0,
          published_at: null,
          created_at: new Date("2026-12-01T00:00:00.000Z"),
          updated_at: new Date("2026-12-01T00:00:00.000Z"),
          category: { id: "category-1", name: "समाचार" },
          author: { id: "author-1", name: "Reporter" },
          tags: [],
        }}
        categories={[]}
        tags={[]}
      />,
    );

    expect(screen.queryByRole("button", { name: "लेख मेट्नुहोस्" })).not.toBeInTheDocument();
  });

  it("shows the delete action when the server grants Admin permission", () => {
    render(
      <EditArticleForm
        article={{
          id: "article-1",
          title: "समाचार शीर्षक",
          title_en: "News headline",
          slug: "news-headline",
          excerpt: "सारांश",
          excerpt_en: "Summary",
          content: "समाचार सामग्री",
          content_en: "News content",
          featured_image: null,
          ai_summary: null,
          status: "DRAFT",
          is_featured: false,
          view_count: 0,
          comment_count: 0,
          published_at: null,
          created_at: new Date("2026-12-01T00:00:00.000Z"),
          updated_at: new Date("2026-12-01T00:00:00.000Z"),
          category: { id: "category-1", name: "समाचार" },
          author: { id: "author-1", name: "Reporter" },
          tags: [],
        }}
        categories={[]}
        tags={[]}
        canDelete
      />,
    );

    expect(screen.getByRole("button", { name: "लेख मेट्नुहोस्" })).toBeInTheDocument();
  });
});
