import { describe, expect, it, vi } from "vitest";
import { getPublicNavItems } from "@/components/layout/navigation-data";
import en from "@/i18n/locales/en.json";
import ne from "@/i18n/locales/ne.json";

describe("getPublicNavItems", () => {
  it("maps active menu items into header navigation groups", async () => {
    const get = vi.fn().mockResolvedValue([
      { id: "home", location: "header", label: "गृहपृष्ठ", label_en: "Home", href: "/", sort_order: 0 },
      { id: "legacy-stock-link", location: "header", label: "Share Markets", href: "/share-market/", sort_order: 1 },
      { id: "world", location: "mobile", label: "विश्व", label_en: "World", href: "/categories/world", sort_order: 1 },
      { id: "footer", location: "footer", label: "About", label_en: "About", href: "/page/about", sort_order: 2 },
    ]);

    const items = await getPublicNavItems({ get });

    expect(get).toHaveBeenCalledWith("/api/v1/menus?location=header");
    expect(items.find((item) => item.key === "home")).toEqual(
      expect.objectContaining({ group: "primary", label: "गृहपृष्ठ" }),
    );
    expect(items.filter((item) => item.group === "primary")).toHaveLength(10);
    expect(items.some((item) => item.key === "legacy-stock-link")).toBe(false);
    expect(items.filter((item) => item.group === "service").map((item) => item.href)).toEqual([
      "/patro", "/rashifal", "/patro/forex", "/galleries", "/web-stories",
    ]);
  });

  it("uses a translated label for the fixed foreign-exchange service item", async () => {
    const items = await getPublicNavItems({ get: vi.fn().mockResolvedValue([]) });
    const forex = items.find((item) => item.href === "/patro/forex");

    expect(forex?.key).toBe("exchangeRate");
    expect(ne.nav.exchangeRate).toBe("विनिमय दर");
    expect(en.nav.exchangeRate).toBe("Exchange Rate");
  });

  it("prefers a managed item when its URL duplicates a fixed service", async () => {
    const get = vi.fn().mockResolvedValue([
      { id: "managed-patro", location: "header", label: "सेवा पात्रो", label_en: "Service Calendar", href: "/patro", sort_order: 0 },
    ]);

    const items = await getPublicNavItems({ get });

    expect(items.filter((item) => item.href === "/patro")).toHaveLength(1);
    expect(items.find((item) => item.href === "/patro")).toEqual(
      expect.objectContaining({ key: "managed-patro", label: "सेवा पात्रो" }),
    );
  });

  it("requests and maps footer menus when a location is supplied", async () => {
    const get = vi.fn().mockResolvedValue([
      { id: "about", location: "footer", label: "हाम्रोबारे", label_en: "About", href: "/page/about", sort_order: 1 },
      { id: "header", location: "header", label: "गृहपृष्ठ", label_en: "Home", href: "/", sort_order: 2 },
    ]);

    const items = await getPublicNavItems({ get }, "footer");

    expect(get).toHaveBeenCalledWith("/api/v1/menus?location=footer");
    expect(items).toEqual([
      expect.objectContaining({ key: "about", label_en: "About", href: "/page/about" }),
    ]);
  });

  it("keeps editorial verticals in the More group", async () => {
    const items = await getPublicNavItems({
      get: vi.fn().mockResolvedValue([
        { id: "investigations", location: "header", label: "अनुसन्धान", label_en: "Investigations", href: "/categories/anveshan", sort_order: 160 },
      ]),
    });

    expect(items.find((item) => item.href === "/categories/anveshan")).toEqual(
      expect.objectContaining({ group: "secondary", label_en: "Investigations" }),
    );
  });

  it("keeps built-in topic navigation when the managed menu is partial", async () => {
    const items = await getPublicNavItems({
      get: vi.fn().mockResolvedValue([
        { id: "editorial-desk", location: "header", label: "सम्पादकीय कक्ष", label_en: "Editorial desk", href: "/page/editorial-desk", sort_order: 90 },
      ]),
    });

    expect(items.filter((item) => item.group === "primary").map((item) => item.href)).toEqual([
      "/", "/categories/samachar", "/categories/rajniti", "/categories/arthatantra",
      "/categories/khelkud", "/categories/bichar", "/categories/prabidhi",
      "/categories/samaj", "/categories/manoranjan", "/categories/world",
    ]);
    expect(items.find((item) => item.href === "/page/editorial-desk")).toEqual(
      expect.objectContaining({ label: "सम्पादकीय कक्ष", label_en: "Editorial desk" }),
    );
  });

  it("does not duplicate a built-in topic when it is managed", async () => {
    const items = await getPublicNavItems({
      get: vi.fn().mockResolvedValue([
        { id: "managed-news", location: "header", label: "मुख्य समाचार", label_en: "Top news", href: "/categories/samachar", sort_order: 1 },
      ]),
    });

    expect(items.filter((item) => item.href === "/categories/samachar")).toEqual([
      expect.objectContaining({ key: "managed-news", label: "मुख्य समाचार" }),
    ]);
    expect(items.some((item) => item.href === "/categories/rajniti")).toBe(true);
  });
});
