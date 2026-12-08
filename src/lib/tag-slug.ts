/** Create a non-empty URL slug, preferring an English tag label when supplied. */
export function slugifyTagName(name: string, englishName?: string | null): string {
  const slugify = (value: string) =>
    value
      .normalize("NFC")
      .toLowerCase()
      .trim()
      .replace(/[^\u0900-\u097F\w\s-]/g, "")
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "");

  return slugify(englishName?.trim() || "") || slugify(name);
}
