"use client";

import { RichEditor } from "@/components/admin/RichEditor";
import { TopStoryPosition } from "@/components/admin/TopStoryPosition";
import { HomepageImages } from "@/components/admin/HomepageImages";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminPath } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

interface Category {
  id: string;
  name: string;
}

interface Tag {
  id: string;
  name: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\u0900-\u097Fa-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function NewArticlePage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState({
    title: "",
    title_en: "",
    slug: "",
    excerpt: "",
    excerpt_en: "",
    content: "",
    content_en: "",
    category_id: "",
    tag_ids: [] as string[],
    featured_image: "",
    ai_summary: "",
    status: "DRAFT" as "DRAFT" | "PUBLISHED" | "ARCHIVED",
    homepage_second_image: null as string | null,
    show_on_homepage: false,
    homepage_position: null as number | null,
    is_featured: false,
  });

  const wordCount = form.content.replace(/<[^>]*>/g, "").split(/\s+/).filter(Boolean).length;
  const readingTime = Math.ceil(wordCount / 200);

  useEffect(() => {
    async function loadOptions() {
      const errors: string[] = [];
      try {
        const res = await fetch("/api/v1/categories");
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          const options: Category[] = data.data || [];
          setCategories(options);
          const id = new URLSearchParams(window.location.search).get("category");
          if (id && options.some(cat => cat.id === id)) {
            setForm(prev => prev.category_id ? prev : { ...prev, category_id: id });
          }
        }
        else errors.push(data.error || "Unable to load categories.");
      } catch {
        errors.push("Network error while loading categories.");
      }

      try {
        const res = await fetch("/api/v1/tags");
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) setTags(data.data || []);
        else errors.push(data.error || "Unable to load tags.");
      } catch {
        errors.push("Network error while loading tags.");
      }

      if (errors.length) setLoadError(errors.join(" "));
    }

    void loadOptions();
  }, []);

  useEffect(() => {
    if (form.title) {
      setForm((prev) => ({ ...prev, slug: slugify(prev.title) }));
    }
  }, [form.title]);

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleTag(tagId: string) {
    setForm((prev) => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter((id) => id !== tagId)
        : [...prev.tag_ids, tagId],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.content.trim()) {
      setError("Enter the Nepali article body before saving.");
      document.getElementById("article-content-ne")?.focus();
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/v1/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        router.push(adminPath("/articles"));
      } else {
        setError(data.error || "Failed to create article");
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    color: "var(--foreground)",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-nepali-serif)" }}>New Article</h1>

      {error && (
        <div className="p-3 rounded-md text-sm" style={{ background: "var(--error-light, #fecaca)", color: "var(--error, #991b1b)" }}>
          {error}
        </div>
      )}
      {loadError && (
        <div role="alert" className="p-3 rounded-md text-sm" style={{ background: "var(--error-light, #fecaca)", color: "var(--error, #991b1b)" }}>
          {loadError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content - 2 cols */}
          <div className="min-w-0 lg:col-span-2 space-y-4">
            <div className="card p-5 space-y-4">
              <div>
                <label htmlFor="article-title-ne" className="block text-sm font-medium mb-1">Title (Nepali)</label>
                <input
                  id="article-title-ne"
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label htmlFor="article-title-en" className="block text-sm font-medium mb-1">Title (English)</label>
                <input
                  id="article-title-en"
                  type="text"
                  value={form.title_en}
                  onChange={(e) => updateField("title_en", e.target.value)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="article-slug" className="block text-sm font-medium mb-1">Slug</label>
                <input
                  id="article-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => updateField("slug", e.target.value)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label htmlFor="article-excerpt" className="block text-sm font-medium mb-1">Excerpt</label>
                <textarea
                  id="article-excerpt"
                  value={form.excerpt}
                  onChange={(e) => updateField("excerpt", e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="article-excerpt-en" className="block text-sm font-medium mb-1">Excerpt (English)</label>
                <textarea id="article-excerpt-en" value={form.excerpt_en} onChange={(event) => updateField("excerpt_en", event.target.value)} rows={2} className="site-field" />
              </div>
              <div>
                <RichEditor id="article-content-ne" label="Content (Nepali)" value={form.content} onChange={(html) => updateField("content", html)} />
                <p className="mt-2 text-sm text-muted">{wordCount} words · ~{readingTime} min</p>
              </div>
              <RichEditor id="article-content-en" label="Content (English)" value={form.content_en} onChange={(html) => updateField("content_en", html)} />
              <div>
                <label htmlFor="article-ai-summary" className="block text-sm font-medium mb-1">AI Summary</label>
                <textarea
                  id="article-ai-summary"
                  value={form.ai_summary}
                  onChange={(e) => updateField("ai_summary", e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Sidebar - 1 col */}
          <div className="space-y-4">
            <div className="card p-5 space-y-4">
              <div>
                <label htmlFor="article-status" className="block text-sm font-medium mb-1">Status</label>
                <select
                  id="article-status"
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value as typeof form.status)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
              <div>
                <label htmlFor="article-category" className="block text-sm font-medium mb-1">Category</label>
                <select
                  id="article-category"
                  value={form.category_id}
                  onChange={(e) => updateField("category_id", e.target.value)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                  required
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span id="article-tags-label" className="block text-sm font-medium mb-1">Tags</span>
                <div
                  role="group"
                  aria-labelledby="article-tags-label"
                  className="max-h-40 overflow-y-auto p-2 rounded-md space-y-1"
                  style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
                >
                  {tags.length === 0 && (
                    <p className="text-xs" style={{ color: "var(--muted)" }}>No tags available</p>
                  )}
                  {tags.map((tag) => (
                    <label key={tag.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.tag_ids.includes(tag.id)}
                        onChange={() => toggleTag(tag.id)}
                      />
                      {tag.name}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="article-featured-image" className="block text-sm font-medium mb-1">Featured Image</label>
                <input
                  id="article-featured-image"
                  type="text"
                  value={form.featured_image}
                  onChange={(event) => updateField("featured_image", event.target.value)}
                  className="site-field"
                  placeholder="https://…"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <MediaPicker buttonText="Choose featured image" onSelect={(asset) => updateField("featured_image", asset.url)} />
                  {form.featured_image && <button type="button" className="editor-tool" onClick={() => updateField("featured_image", "")}>Remove featured image</button>}
                </div>
                {form.featured_image && (
                  <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-md bg-surface-alt">
                    <ImageWithFallback src={form.featured_image} alt="Featured image preview" fill className="object-cover" sizes="(max-width: 1024px) 70vw, 26vw" />
                  </div>
                )}
              </div>
              <TopStoryPosition
                visible={form.show_on_homepage}
                onVisible={visible => setForm(prev => ({
                  ...prev, show_on_homepage: visible, homepage_position: visible ? prev.homepage_position : null,
                }))}
                value={form.homepage_position}
                onChange={value => updateField("homepage_position", value)}
              />
              <HomepageImages first={form.featured_image} second={form.homepage_second_image}
                onChange={value => updateField("homepage_second_image", value)} />
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => updateField("is_featured", e.target.checked)}
                  />
                  <span className="text-sm font-medium">सम्पादकको छनोट · Editor picks</span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full"
              style={{ opacity: submitting ? 0.6 : 1 }}
            >
              {submitting ? "Creating..." : "Create Article"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
