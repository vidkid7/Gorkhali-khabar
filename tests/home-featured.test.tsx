import { act, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RefreshNews } from "@/components/ui/RefreshNews";
import { LatestNews } from "@/components/ui/RankedNews";
import { HeroDeck } from "@/components/home/HeroDeck";
import { CategorySection } from "@/components/home/CategorySection";
import { featureTime } from "@/lib/public-articles";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ language: "en", t: (key: string) => key }) }));
vi.mock("@/components/ads/AdSlot", () => ({ AdSlot: () => null }));

const stories = Array.from({ length: 7 }, (_, i) => ({
  id: String(i), slug: "post-" + i, short_id: i + 1, title: "Article " + i,
  category: { name: "Health", slug: "swasthya", color: "#123456" }, author: {},
}));

it("keeps two editorial picks above ordinary news and never fills a vacant slot with a regular post", () => {
  const deck = (count: number) => {
    const picks = stories.slice(0, count);
    return <><HeroDeck articles={picks} /><LatestNews initial={stories} exclude={picks.map(item => item.id)} /></>;
  };
  const { rerender } = render(deck(3));
  const top = within(screen.getByRole("region", { name: "Top stories" }));
  expect(top.getAllByRole("heading").map(el => el.textContent)).toEqual(["Article 0", "Article 1"]);
  const latest = within(screen.getByRole("region", { name: "Latest news" }));
  expect(latest.getByText("Article 3")).toBeVisible();
  expect(latest.queryByText("Article 1")).toBeNull();
  rerender(deck(1));
  expect(top.getAllByRole("heading")).toHaveLength(1);
  rerender(deck(0));
  expect(screen.queryByRole("region", { name: "Top stories" })).toBeNull();
  expect(latest.getByText("Article 0")).toBeVisible();
});

it("shows a second homepage image only when selected and distinct", () => {
  const first = { ...stories[0], featured_image: "/primary.jpg" };
  const { container, rerender } = render(<HeroDeck articles={[first]} />);
  expect(container.querySelectorAll("img")).toHaveLength(1);
  rerender(<HeroDeck articles={[{ ...first, homepage_second_image: "/second.jpg" }]} />);
  expect(container.querySelectorAll("img")).toHaveLength(2);
  rerender(<HeroDeck articles={[{ ...first, homepage_second_image: "/primary.jpg" }]} />);
  expect(container.querySelectorAll("img")).toHaveLength(1);
});

it.each(["grid", "featured", "list"] as const)("keeps category links in order for %s sections", layout => {
  const articles = stories.map(story => ({ ...story, view_count: 0, excerpt: "Lead summary" }));
  const section = (count: number) => (
    <CategorySection sectionKey="health" title="Health" slug="swasthya" color="#123456"
      layout={layout} articles={articles.slice(0, count)} />
  );
  const { rerender } = render(section(0));
  expect(screen.queryByRole("link")).toBeNull();
  for (const count of [1, 2, 3, 4, 5, 6]) {
    rerender(section(count));
    expect(screen.getAllByText("Lead summary")[0]).toBeVisible();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getAllByRole("link").map(link => link.getAttribute("href"))).toEqual([
      "/categories/swasthya", ...articles.slice(0, count).map(article => `/p/${article.short_id}`),
    ]);
  }
});

it("only changes the featured order on selection, publishing or removal", () => {
  const selected = { status: "PUBLISHED", is_featured: true };
  expect(featureTime(null, selected)).toBeInstanceOf(Date);
  expect(featureTime({ ...selected, is_featured: false }, { is_featured: true })).toBeInstanceOf(Date);
  expect(featureTime({ ...selected, status: "DRAFT" }, { status: "PUBLISHED" })).toBeInstanceOf(Date);
  expect(featureTime(selected, selected)).toBeUndefined();
  expect(featureTime(selected, { is_featured: false })).toBeNull();
  expect(featureTime(selected, { status: "DRAFT" })).toBeNull();
});

it("refreshes the latest headlines without repeating the current post", async () => {
  vi.useFakeTimers();
  try {
    const newStory = { ...stories[0], id: "new", short_id: 20, title: "New arrival" };
    const { rerender } = render(<><RefreshNews /><LatestNews initial={stories} exclude={["0"]} /></>);
    await act(async () => { await vi.advanceTimersByTimeAsync(30000); });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(refresh).toHaveBeenCalledOnce();
    rerender(<LatestNews initial={[newStory, ...stories]} exclude={["0"]} />);
    expect(screen.getByText("New arrival").closest("a")).toHaveAttribute("href", "/p/20");
    expect(screen.queryByText("Article 0")).toBeNull();
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
