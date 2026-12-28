import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MgidSidebar } from "@/components/ads/Mgid";
import { AdSlot } from "@/components/ads/AdSlot";

const campaign = {
  id: "aashatech-header",
  title: "AashaTech Digital Systems",
  image_url: "/images/ads/aashatech/aashatech-leaderboard.webp",
  target_url: "https://www.aashatech.com/",
  position: { type: "HEADER", width: 728, height: 90 },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

it("requests only the matching MGID placement when switching from desktop to mobile", () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal("matchMedia", vi.fn(() => media));
  vi.stubGlobal("_mgq", []);
  const { container } = render(<MgidSidebar />);
  expect(window.matchMedia).toHaveBeenCalledWith("(min-width: 64rem)");
  expect(container.querySelector("[data-widget-id]")).toHaveAttribute("data-widget-id", "2192013");
  media.matches = false;
  act(() => { media.dispatchEvent(new Event("change")); });
  expect(container.querySelectorAll("[data-widget-id]")).toHaveLength(1);
  expect(container.querySelector("[data-widget-id]")).toHaveAttribute("data-widget-id", "2191777");
  expect(window._mgq).toEqual([["_mgc.load"], ["_mgc.load"]]);
});

describe("AdSlot", () => {
  it("renders a disclosed sponsored link and tracks one impression", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/impression")) {
        return new Response(JSON.stringify({ success: true, data: { impressions: 1 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true, data: [campaign] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<AdSlot position="HEADER" />);

    expect(await screen.findByText("विज्ञापन")).toBeVisible();
    expect(screen.getByRole("complementary", { name: "विज्ञापन" })).toHaveAttribute("data-format", "leaderboard");
    expect(screen.getByRole("link"))
      .toHaveAttribute("href", "https://www.aashatech.com/");
    expect(screen.getByRole("img", { name: "AashaTech Digital Systems" })).toHaveAttribute("width", "728");
    expect(screen.getByRole("img")).toHaveClass("ad-slot__image");
    expect(screen.getByRole("link")).toHaveAttribute(
      "rel",
      expect.stringContaining("sponsored"),
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/v1/ads/aashatech-header/impression",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it.each(["leaderboard", "mobile-sticky"] as const)("leaves an unfilled %s slot out of the page", async (format) => {
    const fetchMock = vi.fn(async () => Response.json({ success: true, data: [] }));
    vi.stubGlobal("fetch", fetchMock);

    render(<AdSlot position={format === "leaderboard" ? "HEADER" : "FOOTER"} format={format} dismissible />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByRole("complementary", { name: "विज्ञापन" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "विज्ञापन बन्द गर्नुहोस्" })).not.toBeInTheDocument();
  });

  it("lets readers dismiss a configured mobile campaign", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: true, data: [campaign] })));

    render(<AdSlot position="FOOTER" format="mobile-sticky" dismissible />);
    const close = await screen.findByRole("button", { name: "विज्ञापन बन्द गर्नुहोस्" });
    expect(screen.getByRole("link", { name: "AashaTech Digital Systems" })).toBeInTheDocument();
    fireEvent.click(close);
    expect(screen.queryByRole("complementary", { name: "विज्ञापन" })).not.toBeInTheDocument();
  });

  it("constrains sidebar advertisements to their intended creative width", async () => {
    const sidebarCampaign = {
      ...campaign,
      id: "aashatech-sidebar",
      position: { type: "SIDEBAR", width: 300, height: 250 },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        return new Response(
          JSON.stringify({
            success: true,
            data: url.includes("/impression") ? { impressions: 1 } : [sidebarCampaign],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }),
    );

    render(<AdSlot position="SIDEBAR" />);

    expect(await screen.findByRole("complementary", { name: "विज्ञापन" })).toHaveAttribute("data-format", "sidebar");
    expect(screen.getByRole("img", { name: "AashaTech Digital Systems" })).toHaveAttribute("width", "300");
  });
});
