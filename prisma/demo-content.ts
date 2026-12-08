import type { Category, PrismaClient } from "@prisma/client";

const placeholder = "/images/placeholder-news.svg";
const demoTitle = "सम्पादकीय कक्षको नमुना";
const demoTitleEn = "Editorial desk preview";
const demoBody = "<p>यो गोर्खाली खबरको नमुना सामग्री हो। समाचार, मिडिया र सम्पादकीय उपकरण परीक्षण गर्न यो सामग्री राखिएको छ।</p>";
const demoBodyEn = "<p>This fictional entry is for previewing Gorkhali Khabar’s editorial features.</p>";
const additionalCategories = [
  "samaj", "manoranjan", "world", "koshi-pradesh", "madhesh-pradesh",
  "bagmati-pradesh", "gandaki-pradesh", "lumbini-pradesh", "karnali-pradesh", "sudurpaschim-pradesh",
];

export async function seedDemoContent(
  prisma: PrismaClient,
  categories: Pick<Category, "id" | "slug" | "name" | "name_en">[],
  users: { editor: string; author: string; reader: string },
  date: { ad_date: Date; bs_year: number; bs_month: number; bs_day: number },
) {
  const now = new Date();
  const published = await prisma.article.findFirstOrThrow({
    where: { slug: "pm-new-development-policy" }, select: { id: true, category_id: true },
  });

  const articles = categories
    .filter(category => additionalCategories.includes(category.slug))
    .map(category => ({
      slug: `demo-${category.slug}-community-desk`,
      title: `${category.name} — नमुना समाचार`,
      title_en: `${category.name_en ?? category.name} — Demo story`,
      excerpt: "यो प्रकाशन प्रणाली परीक्षणका लागि तयार गरिएको काल्पनिक समाचार हो।",
      excerpt_en: "A fictional story for testing the publishing workflow.",
      content: demoBody,
      content_en: demoBodyEn,
      featured_image: placeholder,
      category_id: category.id,
      author_id: users.author,
      status: "PUBLISHED",
      published_at: now,
      reading_time: 1,
    }));

  await prisma.$transaction([
    prisma.article.createMany({ data: articles, skipDuplicates: true }),
    prisma.article.createMany({
      data: {
        slug: "demo-draft-from-the-newsroom",
        title: "समाचार कक्षको नमुना मस्यौदा",
        title_en: "Sample newsroom draft",
        content: demoBody,
        content_en: demoBodyEn,
        category_id: published.category_id,
        author_id: users.author,
      },
      skipDuplicates: true,
    }),
    prisma.contentPage.createMany({
      data: { slug: "demo-editorial-desk", title: demoTitle, title_en: demoTitleEn, body: demoBody, body_en: demoBodyEn },
      skipDuplicates: true,
    }),
    prisma.editorialMenu.createMany({
      data: ["header", "footer", "mobile"].map(location => ({
        id: `demo-menu-${location}`, location, label: demoTitle, label_en: demoTitleEn,
        href: "/page/demo-editorial-desk", sort_order: 90,
      })),
      skipDuplicates: true,
    }),
    prisma.homepageSection.createMany({
      data: ["samachar", "samaj", "manoranjan", "swasthya", "arthatantra", "khelkud", "prabidhi", "world"]
        .flatMap((slug, sort_order) => {
          const category = categories.find(item => item.slug === slug);
          return category ? [{
            section_key: `demo-${slug}`, category_slug: slug, title: category.name,
            title_en: category.name_en, layout: sort_order === 0 ? "featured" : "grid", sort_order,
          }] : [];
        }),
      skipDuplicates: true,
    }),
    prisma.webStory.createMany({
      data: {
        slug: "demo-from-the-newsroom", title: "नमुना: समाचार कक्षको एक दिन", category_id: published.category_id,
        slides: [
          { title: "योजना", text: "समाचारको योजना बनाउनुहोस्।", image: placeholder },
          { title: "प्रकाशन", text: "सम्पादन र समीक्षा पछि प्रकाशित गर्नुहोस्।", image: placeholder },
        ],
      },
      skipDuplicates: true,
    }),
    prisma.panchangData.createMany({
      data: { ...date, tithi: "नमुना तिथि", nakshatra: "नमुना नक्षत्र", sunrise: "06:45", sunset: "17:15" },
      skipDuplicates: true,
    }),
    prisma.holiday.createMany({
      data: { ...date, title: "नमुना सामुदायिक कार्यक्रम", title_en: "Demo community event", type: "observance", is_public: false },
      skipDuplicates: true,
    }),
    prisma.bookmark.createMany({ data: { user_id: users.reader, article_id: published.id }, skipDuplicates: true }),
    prisma.comment.createMany({
      data: { id: "demo-pending-comment", article_id: published.id, user_id: users.reader, content: "नमुना टिप्पणी समीक्षाको प्रतीक्षामा छ।" },
      skipDuplicates: true,
    }),
    prisma.mediaFile.createMany({
      data: {
        id: "demo-media-placeholder", filename: "placeholder-news.svg", original_name: "placeholder-news.svg",
        mime_type: "image/svg+xml", size: 0, url: placeholder, alt_text: "Demo news placeholder", uploaded_by: users.editor,
      },
      skipDuplicates: true,
    }),
    prisma.newsletterSubscription.createMany({
      data: [
        { email: "nepali-reader@demo.invalid", language: "ne", source: "demo" },
        { email: "english-reader@demo.invalid", language: "en", source: "demo" },
      ],
      skipDuplicates: true,
    }),
    prisma.auditLog.createMany({
      data: {
        id: "demo-editorial-audit", admin_id: users.editor, action: "CREATE", entity: "Article",
        entity_id: published.id, new_value: { source: "demo" },
      },
      skipDuplicates: true,
    }),
    prisma.pageView.createMany({
      data: Array.from({ length: 14 }, (_, index) => ({
        id: `demo-story-view-${index}`,
        page_url: "/articles/pm-new-development-policy",
        article_id: published.id,
        created_at: new Date(now.getTime() - index * 4 * 3600000),
      })),
      skipDuplicates: true,
    }),
  ]);

  const blog = await prisma.liveBlog.upsert({
    where: { slug: "demo-community-festival" },
    create: {
      slug: "demo-community-festival", title: "नमुना: सामुदायिक महोत्सव", title_en: "Demo: Community festival",
      summary: "परीक्षणका लागि काल्पनिक लाइभ अपडेट।", summary_en: "Fictional live coverage for the preview.",
      status: "LIVE", started_at: now,
    },
    update: {},
    select: { id: true },
  });
  await prisma.liveBlogPost.createMany({
    data: [
      { id: "demo-live-opening", title: "महोत्सव सुरु", body: demoBody, body_en: demoBodyEn, published_at: now },
      { id: "demo-live-plan", title: "कार्यक्रमको तालिका", body: "<p>सङ्गीत, पुस्तक र स्थानीय परिकारका प्रदर्शनीहरू नमुना कार्यक्रमका भाग हुन्।</p>", body_en: "<p>Music, books, and local food stalls are on the sample schedule.</p>", published_at: new Date(now.getTime() - 30 * 60000) },
    ].map(post => ({ ...post, live_blog_id: blog.id, author_id: users.author })),
    skipDuplicates: true,
  });
}
