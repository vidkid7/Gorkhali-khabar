import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { HeroDeck } from "@/components/home/HeroDeck";
import { featureTime } from "@/lib/public-articles";

vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ language: "en" }) }));
vi.mock("@/components/ads/AdSlot", () => ({ AdSlot: () => null }));

const stories = Array.from({ length: 7 }, (_, i) => ({
  id: String(i), slug: "post-" + i, short_id: i + 1, title: "Article " + i,
  category: { name: "Health", slug: "swasthya", color: "#123456" }, author: {},
}));

it("keeps three editorial picks above ordinary news and never fills a vacant slot with a regular post", () => {
  const { rerender } = render(<HeroDeck articles={stories.slice(0, 3)} latestUpdates={stories} />);
  const top = within(screen.getByRole("region", { name: "Top stories" }));
  expect(top.getAllByRole("heading").map(el => el.textContent)).toEqual(["Article 0", "Article 1", "Article 2"]);
  const latest = within(screen.getByRole("complementary", { name: "Latest news" }));
  expect(latest.getByText("Article 3")).toBeVisible();
  expect(latest.queryByText("Article 1")).toBeNull();
  rerender(<HeroDeck articles={stories.slice(0, 1)} latestUpdates={stories} />);
  expect(top.getAllByRole("heading")).toHaveLength(1);
  rerender(<HeroDeck articles={[]} latestUpdates={stories} />);
  expect(screen.queryByRole("region", { name: "Top stories" })).toBeNull();
  expect(latest.getByText("Article 0")).toBeVisible();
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
