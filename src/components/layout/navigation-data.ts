import { apiClient } from "@/lib/api/client";

export type PublicNavItem = {
  key: string;
  href: string;
  group: "primary" | "secondary" | "service";
  label?: string;
  label_en?: string | null;
};

export const READER_NAV_ITEMS: PublicNavItem[] = [
  { key: "allNews", href: "/news", group: "secondary", label: "सबै समाचार", label_en: "All news" },
  { key: "readerServices", href: "/services", group: "secondary", label: "पाठक सेवा", label_en: "Services" },
  { key: "faq", href: "/faq", group: "secondary", label: "बारम्बार सोधिने प्रश्न", label_en: "FAQ" },
  { key: "contact", href: "/contact", group: "secondary", label: "सम्पर्क", label_en: "Contact" },
];

export const PUBLIC_NAV_ITEMS: PublicNavItem[] = [
  { key: "home", href: "/", group: "primary" },
  { key: "samachar", href: "/categories/samachar", group: "primary" },
  { key: "rajniti", href: "/categories/rajniti", group: "primary" },
  { key: "business", href: "/categories/arthatantra", group: "primary" },
  { key: "khelkud", href: "/categories/khelkud", group: "primary" },
  { key: "bichar", href: "/categories/bichar", group: "primary" },
  { key: "prabidhi", href: "/categories/prabidhi", group: "primary" },
  { key: "samaj", href: "/categories/samaj", group: "primary" },
  { key: "manoranjan", href: "/categories/manoranjan", group: "primary" },
  { key: "world", href: "/categories/world", group: "primary" },
  ...READER_NAV_ITEMS,
  { key: "swasthya", href: "/categories/swasthya", group: "secondary" },
  { key: "shiksha", href: "/categories/shiksha", group: "secondary" },
  { key: "antarrashtriya", href: "/categories/antarrashtriya", group: "secondary" },
  { key: "feature", href: "/categories/feature", group: "secondary" },
  { key: "video", href: "/categories/video", group: "secondary" },
  { key: "patro", href: "/patro", group: "service" },
  { key: "horoscope", href: "/rashifal", group: "service" },
  { key: "exchangeRate", href: "/patro/forex", group: "service" },
  { key: "photoGallery", href: "/galleries", group: "service" },
  { key: "webStories", href: "/web-stories", group: "service", label: "वेब स्टोरी", label_en: "Web Stories" },
];

export const MOBILE_NAV_ITEMS = [
  { key: "home", href: "/" },
  { key: "latest", href: "/#latest-news" },
  { key: "search", href: null },
  { key: "patro", href: "/patro" },
  { key: "profile", href: "/profile" },
] as const;

interface NavigationApi {
  get<T>(path: string): Promise<T>;
}

interface EditorialMenu {
  id: string;
  location: string;
  label: string;
  label_en?: string | null;
  href: string;
  sort_order: number;
}

const FIXED_SERVICE_ITEMS: PublicNavItem[] = [
  { key: "patro", href: "/patro", group: "service" },
  { key: "horoscope", href: "/rashifal", group: "service" },
  { key: "exchangeRate", href: "/patro/forex", group: "service" },
  { key: "photoGallery", href: "/galleries", group: "service" },
  { key: "webStories", href: "/web-stories", group: "service", label: "वेब स्टोरी", label_en: "Web Stories" },
];

const PRIMARY_MENU_HREFS = new Set([
  "/",
  "/categories/samachar",
  "/categories/rajniti",
  "/categories/arthatantra",
  "/categories/khelkud",
  "/categories/prabidhi",
  "/categories/samaj",
  "/categories/bichar",
  "/categories/manoranjan",
  "/categories/world",
]);

export function mergePublicNavItems(
  managed: PublicNavItem[],
  location = "header",
): PublicNavItem[] {
  if (location !== "header") return managed;

  const managedUrls = new Set(managed.map((item) => item.href));
  return [
    ...managed,
    ...FIXED_SERVICE_ITEMS.filter((item) => !managedUrls.has(item.href)),
  ];
}

export async function getPublicNavItems(
  api: NavigationApi = apiClient,
  location = "header",
): Promise<PublicNavItem[]> {
  const menus = await api.get<EditorialMenu[]>(`/api/v1/menus?location=${encodeURIComponent(location)}`);

  const managed: PublicNavItem[] = menus
    .filter((menu) => menu.location === location && !/^\/share-market\/?(?:[?#]|$)/.test(menu.href))
    .sort((a, b) => a.sort_order - b.sort_order)
    .filter((menu) => menu.href !== "/share-market")
    .map((menu) => ({
      key: menu.id,
      href: menu.href,
      group: PRIMARY_MENU_HREFS.has(menu.href) ? "primary" : "secondary",
      label: menu.label,
      label_en: menu.label_en,
    }));

  const defaults = PUBLIC_NAV_ITEMS.filter((item) => item.group !== "service" && item.href !== "/share-market");
  const managedHrefs = new Set(managed.map((item) => item.href));
  const missingDefaults = defaults.filter((item) => !managedHrefs.has(item.href));

  // Editorial menus are managed as optional additions. A partially configured
  // menu must not remove the site's built-in topic navigation.
  const navItems = location === "header"
    ? [...managed, ...missingDefaults]
    : managed.length > 0 ? managed : defaults;

  return mergePublicNavItems(navItems, location);
}
