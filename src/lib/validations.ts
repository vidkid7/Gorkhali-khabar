import { isHomepageImage } from "./editor-media";
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "नाम कम्तीमा २ अक्षरको हुनुपर्छ").max(120),
  email: z.string().trim().toLowerCase().email("मान्य इमेल ठेगाना प्रविष्ट गर्नुहोस्").max(254),
  password: z
    .string()
    .min(8, "पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ")
    .max(128, "पासवर्ड १२८ अक्षरभन्दा लामो हुनु हुँदैन")
    .regex(/[A-Z]/, "कम्तीमा एउटा ठूलो अक्षर चाहिन्छ")
    .regex(/[a-z]/, "कम्तीमा एउटा सानो अक्षर चाहिन्छ")
    .regex(/[0-9]/, "कम्तीमा एउटा अंक चाहिन्छ")
    .regex(/[^A-Za-z0-9]/, "कम्तीमा एउटा विशेष चिन्ह चाहिन्छ"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("मान्य इमेल ठेगाना प्रविष्ट गर्नुहोस्").max(254),
  password: z.string().min(1, "पासवर्ड आवश्यक छ").max(128),
});

const articleFields = z.object({
  title: z.string().min(1, "शीर्षक आवश्यक छ"),
  title_en: z.string().optional(),
  slug: z.string().min(1, "स्लग आवश्यक छ"),
  excerpt: z.string().optional(),
  excerpt_en: z.string().optional(),
  content: z.string().min(1, "सामग्री आवश्यक छ"),
  content_en: z.string().optional(),
  category_id: z.string().min(1, "वर्ग आवश्यक छ"),
  featured_image: z.string().optional(),
  show_on_homepage: z.boolean().optional(),
  homepage_position: z.union([z.literal(1), z.literal(2)]).nullable().optional(),
  homepage_second_image: z.string().trim().max(2048).refine(isHomepageImage, "Choose a local or Cloudinary image.").nullable().optional(),
  ai_summary: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  is_featured: z.boolean(),
  tag_ids: z.array(z.string()).optional(),
});

export const articleSchema = articleFields.extend({
  status: articleFields.shape.status.default("DRAFT"),
  is_featured: articleFields.shape.is_featured.default(false),
});

export const articleUpdateSchema = articleFields.partial();

export const categorySchema = z.object({
  name: z.string().min(1, "नाम आवश्यक छ"),
  name_en: z.string().optional(),
  slug: z.string().min(1, "स्लग आवश्यक छ"),
  description: z.string().optional(),
  color: z.string().default("#c62828"),
  sort_order: z.number().default(0),
  parent_id: z.string().nullable().optional(),
});

export const commentSchema = z.object({
  content: z.string().min(1, "टिप्पणी खाली हुन सक्दैन").max(2000),
  article_id: z.string().min(1),
  parent_id: z.string().nullable().optional(),
});

export const passwordResetSchema = z.object({
  password: z
    .string()
    .min(8, "पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ")
    .max(128, "पासवर्ड १२८ अक्षरभन्दा लामो हुनु हुँदैन")
    .regex(/[A-Z]/, "कम्तीमा एउटा ठूलो अक्षर चाहिन्छ")
    .regex(/[a-z]/, "कम्तीमा एउटा सानो अक्षर चाहिन्छ")
    .regex(/[0-9]/, "कम्तीमा एउटा अंक चाहिन्छ")
    .regex(/[^A-Za-z0-9]/, "कम्तीमा एउटा विशेष चिन्ह चाहिन्छ"),
  token: z.string().regex(/^[a-f0-9]{64}$/i, "अमान्य टोकन"),
});

export const passwordUpdateSchema = z.object({
  password: passwordResetSchema.shape.password,
});

export const rashifalSchema = z.object({
  sign: z.string().min(1, "राशि आवश्यक छ"),
  sign_ne: z.string().optional(),
  bs_year: z.number().int().min(2000).max(2100),
  bs_month: z.number().int().min(1).max(12),
  bs_day: z.number().int().min(1).max(32),
  ad_date: z.string().min(1, "मिति आवश्यक छ"),
  prediction: z.string().min(1, "भविष्यवाणी आवश्यक छ"),
  prediction_en: z.string().optional(),
  rating: z.number().int().min(1).max(5).optional(),
});

export const holidaySchema = z.object({
  title: z.string().min(1, "शीर्षक आवश्यक छ"),
  title_en: z.string().optional(),
  bs_year: z.number().int().min(2000).max(2100),
  bs_month: z.number().int().min(1).max(12),
  bs_day: z.number().int().min(1).max(32),
  ad_date: z.string().min(1, "मिति आवश्यक छ"),
  type: z.string().default("public"),
  is_public: z.boolean().default(true),
  description: z.string().optional(),
  description_en: z.string().optional(),
});

export const panchangSchema = z.object({
  bs_year: z.coerce.number().int().min(1900).max(2200),
  bs_month: z.coerce.number().int().min(1).max(12),
  bs_day: z.coerce.number().int().min(1).max(32),
  ad_date: z.string().date(),
  tithi: z.string().max(255).nullable().optional(),
  nakshatra: z.string().max(255).nullable().optional(),
  yoga: z.string().max(255).nullable().optional(),
  karana: z.string().max(255).nullable().optional(),
  sunrise: z.string().max(255).nullable().optional(),
  sunset: z.string().max(255).nullable().optional(),
  moonrise: z.string().max(255).nullable().optional(),
  rahukaal: z.string().max(255).nullable().optional(),
});

export const goldSilverSchema = z.object({
  date: z.string().min(1, "मिति आवश्यक छ"),
  fine_gold: z.number().positive().optional().nullable(),
  tejabi_gold: z.number().positive().optional().nullable(),
  silver: z.number().positive().optional().nullable(),
  source: z.string().optional(),
});

export const forexSchema = z.object({
  date: z.string().min(1, "मिति आवश्यक छ"),
  currency: z.string().min(1, "मुद्रा आवश्यक छ"),
  currency_name: z.string().optional(),
  unit: z.number().int().positive().default(1),
  buy: z.number().optional().nullable(),
  sell: z.number().optional().nullable(),
});
