"use client";

import { RichEditor } from "@/components/admin/RichEditor";
import { Share2 } from "lucide-react";
import { TopStoryPosition } from "@/components/admin/TopStoryPosition";
import { HomepageImages } from "@/components/admin/HomepageImages";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { ImageWithFallback } from "@/components/ui/ImageWithFallback";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adminPath } from "@/lib/admin-path";
import { formatAdminDate } from "@/lib/admin-date";
import { publicArticlePath } from "@/lib/public-articles";
import {
  ArrowLeft,
  Trash2,
  Eye,
  MessageSquare,
  Calendar,
  Bookmark,
  Save,
  Globe,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
}

interface Tag {
  id: string;
  name: string;
}

interface Article {
  id: string;
  title: string;
  title_en: string | null;
  slug: string;
  short_id?: number;
  excerpt: string | null;
  excerpt_en: string | null;
  content: string;
  content_en: string | null;
  featured_image: string | null;
  homepage_second_image?: string | null;
  ai_summary: string | null;
  status: string;
  is_featured: boolean;
  show_on_homepage?: boolean;
  homepage_position?: number | null;
  share_clicks?: number;
  view_count: number;
  comment_count: number;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
  category: { id: string; name: string };
  author: { id: string; name: string | null };
  tags: { tag: { id: string; name: string } }[];
}

interface EditArticleFormProps {
  article: Article;
  categories: Category[];
  tags: Tag[];
  canDelete?: boolean;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\u0900-\u097Fa-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function EditArticleForm({ article, categories, tags, canDelete = false }: EditArticleFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    title: article.title,
    title_en: article.title_en ?? "",
    slug: article.slug,
    excerpt: article.excerpt ?? "",
    excerpt_en: article.excerpt_en ?? "",
    content: article.content,
    content_en: article.content_en ?? "",
    featured_image: article.featured_image ?? "",
    ai_summary: article.ai_summary ?? "",
    status: article.status,
    homepage_second_image: article.homepage_second_image ?? null,
    show_on_homepage: article.show_on_homepage ?? false,
    homepage_position: article.homepage_position ?? null,
    is_featured: article.is_featured,
    category_id: article.category.id,
    tag_ids: article.tags.map((t) => t.tag.id),
  });

  const wordCount = form.content.replace(/<[^>]*>/g, "").split(/\s+/).filter(Boolean).length;
  const readingTime = Math.ceil(wordCount / 200);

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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.content.trim()) {
      setError("Enter the Nepali article body before saving.");
      document.getElementById("article-edit-content-ne")?.focus();
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/v1/articles/${article.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setSuccess("लेख सफलतापूर्वक अपडेट भयो!");
        router.refresh();
      } else {
        setError(data.error || "अपडेट गर्न सकिएन");
      }
    } catch {
      setError("नेटवर्क त्रुटि भयो");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`"${article.title}" लेख मेट्ने हो? यो कार्य पूर्ववत हुन सक्दैन।`)) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/articles/${article.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        router.push(adminPath("/articles"));
      } else {
        setError(data.error || "मेट्न सकिएन");
        setDeleting(false);
      }
    } catch {
      setError("नेटवर्क त्रुटि भयो");
      setDeleting(false);
    }
  }

  const inputStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    color: "var(--foreground)",
  };

  const statusColors: Record<string, string> = {
    PUBLISHED: "#16a34a",
    DRAFT: "#6b7280",
    ARCHIVED: "#ca8a04",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href={adminPath("/articles")} className="text-sm" style={{ color: "var(--muted)" }}>
              <span className="inline-flex items-center gap-1"><ArrowLeft className="h-4 w-4" />लेखहरू</span>
            </Link>
            <span style={{ color: "var(--muted)" }}>/</span>
            <span className="text-sm font-medium">सम्पादन</span>
          </div>
          <h1 className="text-xl font-bold leading-tight">
            {article.title.length > 60 ? article.title.substring(0, 60) + "…" : article.title}
          </h1>
        </div>
        {canDelete && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="btn-danger btn-sm shrink-0"
          >
            {deleting ? "मेटाउँदै..." : <span className="inline-flex items-center gap-2"><Trash2 className="h-4 w-4" />लेख मेट्नुहोस्</span>}
          </button>
        )}
      </div>

      {/* Article Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Share clicks", value: String(article.share_clicks ?? 0), icon: <Share2 className="h-5 w-5" /> },
          { label: "भ्युज", value: article.view_count.toLocaleString(), icon: <Eye className="h-5 w-5" /> },
          { label: "टिप्पणी", value: article.comment_count.toString(), icon: <MessageSquare className="h-5 w-5" /> },
          { label: "सिर्जना", value: formatAdminDate(article.created_at), icon: <Calendar className="h-5 w-5" /> },
          {
            label: "स्थिति",
            value: article.status,
            icon: <Bookmark className="h-5 w-5" />,
            color: statusColors[article.status],
          },
        ].map((stat) => (
          <div key={stat.label} className="card p-3 text-center">
            <div className="text-lg">{stat.icon}</div>
            <div
              className="text-sm font-bold mt-0.5"
              style={{ color: stat.color || "var(--foreground)" }}
            >
              {stat.value}
            </div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Alerts */}
      {error && (
        <div className="p-3 rounded-md text-sm" style={{ background: "#fecaca", color: "#991b1b" }}>
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-md text-sm" style={{ background: "#bbf7d0", color: "#166534" }}>
          {success}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="min-w-0 lg:col-span-2 space-y-4">
            <div className="card p-5 space-y-4">
              <div>
                <label htmlFor="article-edit-title-ne" className="block text-sm font-medium mb-1">शीर्षक (नेपाली) *</label>
                <input
                  id="article-edit-title-ne"
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                  required
                />
              </div>
              <div>
                <label htmlFor="article-edit-title-en" className="block text-sm font-medium mb-1">Title (English)</label>
                <input
                  id="article-edit-title-en"
                  type="text"
                  value={form.title_en}
                  onChange={(e) => updateField("title_en", e.target.value)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="article-edit-slug" className="block text-sm font-medium mb-1">Slug</label>
                <div className="flex gap-2">
                  <input
                    id="article-edit-slug"
                    type="text"
                    value={form.slug}
                    onChange={(e) => updateField("slug", e.target.value)}
                    className="flex-1 px-3 py-2 rounded-md text-sm"
                    style={inputStyle}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => updateField("slug", slugify(form.title))}
                    className="btn-secondary btn-sm shrink-0"
                    title="Re-generate slug from title"
                  >
                    पुनः बनाउनुहोस्
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="article-edit-excerpt-ne" className="block text-sm font-medium mb-1">सारांश (नेपाली)</label>
                <textarea
                  id="article-edit-excerpt-ne"
                  value={form.excerpt}
                  onChange={(e) => updateField("excerpt", e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="article-edit-excerpt-en" className="block text-sm font-medium mb-1">Excerpt (English)</label>
                <textarea
                  id="article-edit-excerpt-en"
                  value={form.excerpt_en}
                  onChange={(e) => updateField("excerpt_en", e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
              </div>
              <div>
                <RichEditor id="article-edit-content-ne" label="सामग्री (नेपाली) *" value={form.content} onChange={(html) => updateField("content", html)} />
                <p className="mt-2 text-sm text-muted">{wordCount} शब्द · ~{readingTime} min</p>
              </div>
              <RichEditor id="article-edit-content-en" label="Content (English)" value={form.content_en} onChange={(html) => updateField("content_en", html)} />
              <div>
                <label htmlFor="article-edit-ai-summary" className="block text-sm font-medium mb-1">AI सारांश</label>
                <textarea
                  id="article-edit-ai-summary"
                  value={form.ai_summary}
                  onChange={(e) => updateField("ai_summary", e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="card p-5 space-y-4">
              {/* Status */}
              <div>
                <label htmlFor="article-edit-status" className="block text-sm font-medium mb-1">स्थिति</label>
                <select
                  id="article-edit-status"
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value as typeof form.status)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                >
                  <option value="DRAFT">ड्राफ्ट</option>
                  <option value="PUBLISHED">प्रकाशित</option>
                  <option value="ARCHIVED">संग्रहित</option>
                </select>
              </div>

              {/* Category */}
              <div>
                <label htmlFor="article-edit-category" className="block text-sm font-medium mb-1">वर्ग *</label>
                <select
                  id="article-edit-category"
                  value={form.category_id}
                  onChange={(e) => updateField("category_id", e.target.value)}
                  className="w-full px-3 py-2 rounded-md text-sm"
                  style={inputStyle}
                  required
                >
                  <option value="">वर्ग छान्नुहोस्</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tags */}
              <div>
                <span id="article-edit-tags-label" className="block text-sm font-medium mb-1">ट्यागहरू</span>
                <div
                  role="group"
                  aria-labelledby="article-edit-tags-label"
                  className="max-h-40 overflow-y-auto p-2 rounded-md space-y-1"
                  style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
                >
                  {tags.length === 0 && (
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      कुनै ट्याग छैन —{" "}
                      <a href={adminPath("/tags")} className="underline" style={{ color: "var(--accent)" }}>
                        थप्नुहोस्
                      </a>
                    </p>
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

              {/* Featured image */}
              <div>
                <label htmlFor="article-edit-featured-image" className="block text-sm font-medium mb-1">मुख्य फोटो URL</label>
                <input
                  id="article-edit-featured-image"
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

              {/* Featured toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => updateField("is_featured", e.target.checked)}
                />
                <span className="text-sm font-medium">सम्पादकको छनोट · Editor picks</span>
              </label>
            </div>

            {/* Save button */}
            <button
              type="submit"
              disabled={saving}
              className="btn-primary w-full"
              style={{ opacity: saving ? 0.6 : 1 }}
            >
              {saving ? "सेभ गर्दै..." : <span className="inline-flex items-center justify-center gap-2"><Save className="h-4 w-4" />परिवर्तन सेभ गर्नुहोस्</span>}
            </button>

            {/* View on site */}
            {article.status === "PUBLISHED" && (
              <a
                href={publicArticlePath(article.slug, article.short_id)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary w-full text-center block"
              >
                <span className="inline-flex items-center justify-center gap-2"><Globe className="h-4 w-4" />साइटमा हेर्नुहोस्</span>
              </a>
            )}

            {/* Article metadata */}
            <div className="card p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                जानकारी
              </h3>
              <div className="text-xs space-y-1" style={{ color: "var(--muted)" }}>
                <p><span className="font-medium">लेखक:</span> {article.author.name}</p>
                <p><span className="font-medium">ID:</span> <code className="text-[10px]">{article.id}</code></p>
                <p>
                  <span className="font-medium">सिर्जना:</span>{" "}
                  {formatAdminDate(article.created_at)}
                </p>
                {article.published_at && (
                  <p>
                    <span className="font-medium">प्रकाशित:</span>{" "}
                    {formatAdminDate(article.published_at)}
                  </p>
                )}
                <p>
                  <span className="font-medium">अन्तिम अपडेट:</span>{" "}
                  {formatAdminDate(article.updated_at)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
