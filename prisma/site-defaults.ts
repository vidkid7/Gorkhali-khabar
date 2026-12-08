import type { Prisma, PrismaClient } from "@prisma/client";


const categories = [
  { name: "समाचार",          name_en: "News",          slug: "samachar",       color: "#c62828", sort_order: 1  },
  { name: "राजनीति",         name_en: "Politics",      slug: "rajniti",        color: "#1565c0", sort_order: 2  },
  { name: "अर्थतन्त्र",      name_en: "Economy",       slug: "arthatantra",    color: "#2e7d32", sort_order: 3  },
  { name: "खेलकुद",          name_en: "Sports",        slug: "khelkud",        color: "#e65100", sort_order: 4  },
  { name: "प्रविधि",         name_en: "Technology",    slug: "prabidhi",       color: "#6a1b9a", sort_order: 5  },
  { name: "विचार",           name_en: "Opinion",       slug: "bichar",         color: "#00838f", sort_order: 6  },
  { name: "अन्तर्वार्ता",    name_en: "Interview",     slug: "antarvaarta",    color: "#4e342e", sort_order: 7  },
  { name: "फिचर",            name_en: "Feature",       slug: "feature",        color: "#ad1457", sort_order: 8  },
  { name: "कभर स्टोरी",      name_en: "Cover Story",   slug: "cover-story",    color: "#bf360c", sort_order: 9  },
  { name: "सप्ताहान्त",      name_en: "Weekend",       slug: "saptaahanta",    color: "#558b2f", sort_order: 10 },
  { name: "अन्तर्राष्ट्रिय", name_en: "International", slug: "antarrashtriya", color: "#283593", sort_order: 11 },
  { name: "साहित्य",         name_en: "Literature",    slug: "sahitya",        color: "#6d4c41", sort_order: 12 },
  { name: "विचित्र संसार",   name_en: "Weird World",   slug: "bichitra",       color: "#f57f17", sort_order: 13 },
  { name: "भिडियो",          name_en: "Video",         slug: "video",          color: "#d50000", sort_order: 14 },
  { name: "फोटो ग्यालेरी",   name_en: "Photo Gallery", slug: "photo-gallery",  color: "#0097a7", sort_order: 15 },
  { name: "स्वास्थ्य",       name_en: "Health",        slug: "swasthya",       color: "#00695c", sort_order: 16 },
  { name: "शिक्षा",          name_en: "Education",     slug: "shiksha",        color: "#1976d2", sort_order: 17 },
  { name: "समाज", name_en: "Society", slug: "samaj", color: "#2e7d32", sort_order: 18 },
  { name: "मनोरञ्जन", name_en: "Entertainment", slug: "manoranjan", color: "#6a1b9a", sort_order: 19 },
  { name: "विश्व", name_en: "World", slug: "world", color: "#37474f", sort_order: 20 },
  { name: "कोशी प्रदेश", name_en: "Koshi Province", slug: "koshi-pradesh", color: "#07579b", sort_order: 21 },
  { name: "मधेश प्रदेश", name_en: "Madhesh Province", slug: "madhesh-pradesh", color: "#07579b", sort_order: 22 },
  { name: "बागमती प्रदेश", name_en: "Bagmati Province", slug: "bagmati-pradesh", color: "#07579b", sort_order: 23 },
  { name: "गण्डकी प्रदेश", name_en: "Gandaki Province", slug: "gandaki-pradesh", color: "#07579b", sort_order: 24 },
  { name: "लुम्बिनी प्रदेश", name_en: "Lumbini Province", slug: "lumbini-pradesh", color: "#07579b", sort_order: 25 },
  { name: "कर्णाली प्रदेश", name_en: "Karnali Province", slug: "karnali-pradesh", color: "#07579b", sort_order: 26 },
  { name: "सुदूरपश्चिम प्रदेश", name_en: "Sudurpashchim Province", slug: "sudurpaschim-pradesh", color: "#07579b", sort_order: 27 },
];

const siteSettings: Record<string, Prisma.InputJsonValue> = {
  site_name: { ne: "गोर्खाली खबर", en: "Gorkhali Khabar" },
  site_tagline: { ne: "सत्य, सन्तुलित र समयमै", en: "Truthful, balanced, and timely" },
  site_logo: "/icons/logo.png",
  site_favicon: "/icons/logo.png",
  primary_color: "#07579B",
  contact_phone: "",
  contact_email: "",
  contact_address: { ne: "", en: "" },
  registration_number: "",
  social_facebook:  "",
  social_twitter:   "",
  social_youtube:   "",
  social_instagram: "",
  social_tiktok:    "",
  homepage_section_order: ["breaking","hero","samachar","reels","feature","cover-story","saptaahanta","prabidhi","antarvaarta","khelkud","sahitya","antarrashtriya","video","bichitra","photo-gallery"],
  features_comments: true,
  features_bookmarks: true,
  features_reels: true,
  features_galleries: true,
  copyright_text: { ne: "© {year} गोर्खाली खबर।", en: "© {year} Gorkhali Khabar." },
};

const quickLinks = [
  {
    slug: "patro", href: "/patro",
    title_ne: "पात्रो", title_en: "Patro",
    description_ne: "नेपाली पात्रो र मिति", description_en: "Nepali calendar & dates",
    icon_key: "CalendarDays", accent_color: "#c62828", sort_order: 10,
  },
  {
    slug: "rashifal", href: "/rashifal",
    title_ne: "राशिफल", title_en: "Horoscope",
    description_ne: "आजको राशिफल", description_en: "Today's horoscope",
    icon_key: "Sparkles", accent_color: "#6a1b9a", sort_order: 20,
  },
  {
    slug: "share-market", href: "/share-market",
    title_ne: "शेयर बजार", title_en: "Share Market",
    description_ne: "नेप्से परिसूचक र शेयर भाव", description_en: "NEPSE index & quotes",
    icon_key: "ChartNoAxesCombined", accent_color: "#07579b", sort_order: 30,
  },
  {
    slug: "finance", href: "/finance",
    title_ne: "वित्त", title_en: "Finance",
    description_ne: "विदेशी मुद्रा र दर", description_en: "Exchange rates & finance",
    icon_key: "Landmark", accent_color: "#2e7d32", sort_order: 40,
  },
  {
    slug: "gold-silver", href: "/patro/gold-silver",
    title_ne: "सुन-चाँदी", title_en: "Gold & Silver",
    description_ne: "आजको भाउ", description_en: "Today's price",
    icon_key: "Coins", accent_color: "#b45309", sort_order: 50,
  },
  {
    slug: "weather", href: "/#weather",
    title_ne: "मौसम", title_en: "Weather",
    description_ne: "ताजा मौसम अपडेट", description_en: "Latest weather",
    icon_key: "CloudSun", accent_color: "#00838f", sort_order: 60,
  },
];

export async function seedSiteDefaults(prisma: PrismaClient) {
  await prisma.$transaction([
    prisma.category.createMany({ data: categories, skipDuplicates: true }),
    prisma.siteSettings.createMany({
      data: Object.entries(siteSettings).map(([key, value]) => ({ key, value })),
      skipDuplicates: true,
    }),
    prisma.quickLink.createMany({ data: quickLinks, skipDuplicates: true }),
  ]);
}
