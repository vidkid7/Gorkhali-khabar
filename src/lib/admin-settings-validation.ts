const STRING_SETTINGS = new Set([
  "contact_phone",
  "registration_number",
  "editor_name",
]);
const URL_SETTINGS = new Set([
  "social_facebook",
  "social_twitter",
  "social_youtube",
  "social_instagram",
  "social_tiktok",
]);
const IMAGE_SETTINGS = new Set(["site_logo", "site_favicon"]);
const LOCALIZED_SETTINGS = new Set([
  "site_name",
  "site_tagline",
  "contact_address",
  "copyright_text",
]);
const FEATURE_SETTINGS = new Set([
  "features_comments",
  "features_bookmarks",
  "features_reels",
  "features_galleries",
]);

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isImageUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  return isHttpUrl(value);
}

function isLocalizedValue(value: unknown): value is { ne: string; en: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const localized = value as Record<string, unknown>;
  return typeof localized.ne === "string" && typeof localized.en === "string";
}

function isJsonValue(value: unknown, depth = 0): boolean {
  if (depth > 12) return false;
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every((item) => isJsonValue(item, depth + 1));
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).every((item) => isJsonValue(item, depth + 1));
  }
  return false;
}

export function validateAdminSettingsInput(body: unknown): string | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "अमान्य डाटा ढाँचा";
  }

  const entries = Object.entries(body as Record<string, unknown>);
  if (entries.length === 0) return "अपडेट गर्न कुनै सेटिङ प्रदान गरिएको छैन";

  for (const [key, value] of entries) {
    if (!key.trim() || key.length > 100 || !isJsonValue(value)) {
      return "अमान्य सेटिङ मान";
    }

    if (key === "contact_email") {
      if (
        typeof value !== "string" ||
        value.length > 254 ||
        (value !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      ) return "सम्पर्क इमेल मान्य हुनुपर्छ";
      continue;
    }

    if (key === "primary_color") {
      if (typeof value !== "string" || !/^#[\da-f]{6}$/i.test(value)) {
        return "मुख्य रङ ६ अङ्कको HEX मान हुनुपर्छ";
      }
      continue;
    }

    if (FEATURE_SETTINGS.has(key)) {
      if (typeof value !== "boolean") return "सुविधा सेटिङहरू boolean हुनुपर्छ";
      continue;
    }

    if (key === "homepage_section_order") {
      if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
        return "मुख्य पृष्ठ खण्ड क्रम string सूची हुनुपर्छ";
      }
      continue;
    }

    if (LOCALIZED_SETTINGS.has(key)) {
      if (!isLocalizedValue(value)) return "भाषा अनुसारका सेटिङमा Nepali र English पाठ हुनुपर्छ";
      continue;
    }

    if (IMAGE_SETTINGS.has(key)) {
      if (typeof value !== "string" || value.length > 2048 || !isImageUrl(value)) {
        return "लोगो र favicon का लागि मान्य http(s) URL वा स्थानीय पथ दिनुहोस्";
      }
      continue;
    }

    if (URL_SETTINGS.has(key)) {
      if (typeof value !== "string" || value.length > 2048 || (value !== "" && !isHttpUrl(value))) {
        return "सामाजिक सञ्जालका लागि मान्य http(s) URL दिनुहोस्";
      }
      continue;
    }

    if (STRING_SETTINGS.has(key) && (typeof value !== "string" || value.length > 255)) {
      return "सम्पर्क विवरण २५५ अक्षरभन्दा छोटो हुनुपर्छ";
    }
  }

  return null;
}
